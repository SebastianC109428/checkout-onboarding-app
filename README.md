# Checkout Onboarding App

SPA *mobile first* para comprar un producto pagando con tarjeta de crédito a través de una pasarela de pagos (sandbox): muestra el producto y su stock, pide los datos de tarjeta y de entrega, muestra el resumen, procesa el pago, informa el resultado y regresa al producto con el stock actualizado.

## Enlaces

| | URL |
|---|---|
| **App desplegada (AWS)** | https://d2kynfdrsfxoqv.cloudfront.net |
| **API – Swagger (público)** | https://d2kynfdrsfxoqv.cloudfront.net/api/docs |
| **Repositorio** | https://github.com/SebastianC109428/checkout-onboarding-app |

**Tarjetas de prueba (sandbox):** `4242 4242 4242 4242` → aprobada · `4111 1111 1111 1111` → rechazada. Cualquier fecha futura y CVC de 3 dígitos.

> **Nota:** la API corre en AWS Lambda. Si no ha recibido tráfico en un rato, la **primera petición puede tardar unos segundos** mientras la función arranca (*cold start*); las siguientes responden de inmediato.

---

## Flujo de negocio (5 pasos)

```
1. Producto ─► 2. Tarjeta / Entrega (modal) ─► 3. Resumen (backdrop) ─► 4. Estado final ─► 5. Producto (stock actualizado)
```

1. **Producto:** lista de productos con descripción, precio y unidades disponibles; selector de cantidad y botón *"Pagar con tarjeta de crédito"*.
2. **Tarjeta y entrega:** modal con validación de tarjeta (Luhn, fecha vigente, CVC), detección de marca **VISA / Mastercard**, datos de contacto y entrega, y aceptación de los términos de la pasarela. La tarjeta se **tokeniza directamente con la pasarela** desde el navegador.
3. **Resumen:** backdrop con valor del producto, **tarifa base**, **tarifa de envío** y total.
4. **Pago y estado final:** el backend crea la transacción en `PENDING`, cobra en la pasarela, actualiza el resultado, asigna la entrega y descuenta el stock. Si el pago queda pendiente, el frontend consulta el estado periódicamente.
5. **Regreso al producto** (botón o automático) con el stock recargado.

**Resiliencia:** el progreso se guarda en `localStorage` (sin datos sensibles) y se recupera al refrescar en cualquier paso.

---

## Arquitectura

```
Usuario ──HTTPS──► CloudFront ──┬── /*      ─► S3 (SPA React, privado con OAC)
                                └── /api/*  ─► Lambda Function URL (API NestJS)
                                                 ├── RDS PostgreSQL (subred aislada)
                                                 ├── Secrets Manager (credenciales y llaves)
                                                 └── Pasarela de pagos (vía instancia NAT)
```

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + TypeScript + Vite, **Redux Toolkit** (Flux), CSS Modules con flexbox/grid |
| Backend | **NestJS 12** + TypeScript, arquitectura **hexagonal (Ports & Adapters)**, **Railway Oriented Programming** con `neverthrow` |
| Base de datos | PostgreSQL 16 + TypeORM |
| Tests | **Jest** en ambos proyectos (React Testing Library en el frontend) |
| Infraestructura | **AWS CDK** (TypeScript): CloudFront, S3, Lambda, RDS, VPC, Secrets Manager |

### Estructura del repositorio

```
backend/            API NestJS
  src/
    domain/           Entidades, errores de dominio, puertos (interfaces) y reglas puras (pricing)
    application/      Casos de uso (ROP) y servicio de finalización de transacciones
    infrastructure/   Adaptadores: TypeORM/PostgreSQL, pasarela de pagos HTTP, seed, carga de secretos
    interfaces/http/  Controllers, DTOs con validación, mapeo de errores a HTTP, Swagger
    main.ts           Servidor local
    lambda.ts         Entrada en AWS Lambda
frontend/           SPA React
  src/
    app/              Store de Redux y persistencia en localStorage
    features/         products/ y checkout/ (slices, thunks, pantallas)
    components/       Componentes reutilizables
    api/              Clientes HTTP (API propia y pasarela)
    utils/            Validación de tarjeta, formato de moneda, ids
infra/              Stack de AWS CDK
docker-compose.yml  PostgreSQL local
```

### Backend: hexagonal + ROP

- **Dominio** sin dependencias de frameworks: entidades, errores tipados (`DomainError`) y **puertos** (`ProductRepository`, `TransactionRepository`, `PaymentGatewayPort`, …).
- **Casos de uso** en `application/` (sin decoradores de Nest). Cada paso devuelve `Ok | Err` y el primer error corta el flujo:

  ```
  validar cantidad → producto existe → hay stock → guardar cliente → crear transacción PENDING
  → crear entrega → cobrar en la pasarela → aplicar resultado (stock + entrega)
  ```
- **Adaptadores** en `infrastructure/`: TypeORM para PostgreSQL y un cliente HTTP para la pasarela. Cambiar de base de datos o de pasarela solo implica escribir otro adaptador.
- Los **controllers** solo traducen HTTP ↔ caso de uso; la lógica de negocio no vive en ellos.

---

## Modelo de datos

```mermaid
erDiagram
    PRODUCTS ||--o{ TRANSACTIONS : "se compra en"
    CUSTOMERS ||--o{ TRANSACTIONS : "realiza"
    TRANSACTIONS ||--o| DELIVERIES : "genera"
    CUSTOMERS ||--o{ DELIVERIES : "recibe"

    PRODUCTS {
        uuid id PK
        varchar name
        text description
        varchar image_url
        int price_in_cents "CHECK > 0"
        int stock "CHECK >= 0"
    }
    CUSTOMERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar phone
        timestamptz created_at
    }
    TRANSACTIONS {
        uuid id PK
        varchar reference UK "tambien Idempotency-Key"
        uuid product_id FK
        uuid customer_id FK
        int quantity
        int product_amount_in_cents
        int base_fee_in_cents
        int delivery_fee_in_cents
        int total_amount_in_cents
        varchar currency "COP"
        varchar status "PENDING, APPROVED, DECLINED, VOIDED, ERROR"
        varchar gateway_transaction_id
        timestamptz created_at
        timestamptz updated_at
    }
    DELIVERIES {
        uuid id PK
        uuid transaction_id FK
        uuid customer_id FK
        varchar address
        varchar city
        varchar region
        varchar postal_code
        varchar status "PENDING, ASSIGNED, CANCELLED"
        timestamptz created_at
    }
```

- Los montos se guardan en **centavos (enteros)** para evitar errores de redondeo.
- `deliveries.transaction_id` es único: una entrega por transacción.
- La base se inicializa con **4 productos de ejemplo** (seed automático si la tabla está vacía). No hay endpoint para crear productos.

---

## API

Documentación interactiva: **[Swagger](https://d2kynfdrsfxoqv.cloudfront.net/api/docs)**. Todas las rutas usan el prefijo `/api`.

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `GET` | `/products` | Productos con stock | 200 |
| `GET` | `/products/:id` | Detalle de un producto | 200, 400 (id no UUID), 404 |
| `GET` | `/checkout/fees` | Tarifa base y de envío (para el resumen) | 200 |
| `POST` | `/transactions` | Crea la transacción, cobra y devuelve el resultado | 201, 400, 404, 409 (sin stock), 502 |
| `GET` | `/transactions/:id` | Estado; si sigue `PENDING`, sincroniza con la pasarela | 200, 400, 404 |
| `GET` | `/customers/:id` | Cliente | 200, 400, 404 |
| `GET` | `/deliveries/:id` | Entrega | 200, 400, 404 |

Ejemplo de `POST /api/transactions` (header opcional `Idempotency-Key: <uuid>`):

```json
{
  "productId": "uuid",
  "quantity": 1,
  "customer": { "fullName": "Ana Pérez", "email": "ana@mail.com", "phone": "3001234567" },
  "delivery": { "address": "Calle 10 # 20-30", "city": "Bogotá", "region": "Cundinamarca", "postalCode": "110111" },
  "payment": { "cardToken": "tok_test_...", "acceptanceToken": "...", "acceptPersonalAuth": "...", "installments": 1 }
}
```

### Validaciones y casos reales contemplados

- **DTOs validados** (`class-validator`): UUIDs, email, teléfono, código postal, cantidad 1–5, cuotas 1–36. Se rechazan campos no esperados (`forbidNonWhitelisted`).
- **El total lo calcula el servidor**: nunca se confía en montos enviados por el cliente.
- **Stock**: se valida antes de cobrar (409) y se descuenta con una sentencia SQL atómica (`stock = stock - n WHERE stock >= n`), sin sobreventa con compras simultáneas.
- **Sin doble cobro**: `Idempotency-Key` (el frontend la conserva entre reintentos) y transición de estado atómica `PENDING → final`, de modo que stock y entrega se actualizan una sola vez aunque haya consultas concurrentes.
- **Falla de la pasarela**: la transacción queda en `ERROR` (no se pierde el registro); si la pasarela no responde al consultar el estado, se devuelve el estado actual y el cliente reintenta.
- **Errores sin filtrar detalles internos**: los errores de base de datos se responden como 500 genérico.

---

## Seguridad y manejo de datos sensibles

- **Los datos de la tarjeta nunca llegan al backend**: el navegador los envía directamente a la pasarela (HTTPS, llave pública) y el backend solo recibe el **token**.
- **Nada sensible en el navegador**: en Redux/`localStorage` solo se guardan marca y últimos 4 dígitos; el token de tarjeta vive en memoria y se descarta tras el pago. Al refrescar en el resumen se vuelve a pedir la tarjeta.
- **Firma de integridad** (SHA-256) calculada en el servidor; la llave privada y los secretos **nunca** están en el código ni en el repositorio.
- En AWS, credenciales de base de datos y llaves de la pasarela viven en **Secrets Manager** y la Lambda las lee al arrancar.
- **La API solo acepta tráfico de CloudFront** (header secreto de origen); RDS está en una **subred aislada** y solo acepta conexiones desde la Lambda; el bucket S3 es privado (OAC).

---

## Tests y cobertura (Jest)

| Proyecto | Suites | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| **Backend** | 19 | 102 | **99.09 %** | **87.5 %** | **97.05 %** | **98.96 %** |
| **Frontend** | 18 | 121 | **100 %** | **98.53 %** | **100 %** | **100 %** |

Ambos proyectos tienen un **umbral mínimo de 80 %** configurado en Jest (la ejecución falla si no se cumple). Se excluyen del cálculo solo los archivos de arranque y cableado (`main.ts`, `lambda.ts`, módulos de Nest, entidades ORM declarativas).

```bash
cd backend  && npm run test:cov
cd frontend && npm run test:cov
```

---

## Ejecutar en local

Requisitos: Node.js 22+, Docker.

```bash
# 1. Base de datos
docker compose up -d                      # PostgreSQL en localhost:5433

# 2. API  →  http://localhost:3000/api  (Swagger en /api/docs)
cd backend
cp .env.example .env                      # completar PAYMENT_* con las llaves de sandbox
npm install
npm run start:dev

# 3. Frontend  →  http://localhost:5173
cd frontend
cp .env.example .env                      # completar VITE_PAYMENT_* (URL sandbox y llave PÚBLICA)
npm install
npm run dev
```

---

## Despliegue en AWS (CDK)

Servicios: **CloudFront, S3, Lambda, RDS (PostgreSQL), VPC, Secrets Manager**. Todo definido como código en `infra/lib/checkout-stack.ts`.

```bash
# 1. Llaves de la pasarela en Secrets Manager (una vez)
cd infra
cp payment-secret.example.json payment-secret.json   # completar; está en .gitignore
aws secretsmanager create-secret --name checkout/payment --secret-string file://payment-secret.json
rm payment-secret.json

# 2. Frontend de producción: crear frontend/.env.production con
#      VITE_API_URL=/api
#      VITE_PAYMENT_API_URL=<url sandbox>
#      VITE_PAYMENT_PUBLIC_KEY=<llave pública>
cd ../frontend && npm run build

# 3. Empaquetar la API para Lambda
cd ../backend && npm run package:lambda

# 4. Desplegar
cd ../infra
npm install
npx cdk bootstrap        # solo la primera vez
npx cdk deploy
```

Decisiones:
- **Lambda + RDS** (servicios recomendados) en lugar de un servidor: la Lambda corre en una subred privada y sale a internet por una **instancia NAT** pequeña (más económica que un NAT Gateway).
- **Un solo dominio** (CloudFront sirve el frontend y enruta `/api/*` a la Lambda): HTTPS de punta a punta y sin problemas de CORS.
- La API se empaqueta como **.zip** (`npm run package:lambda`); también se incluye `Dockerfile.lambda` como alternativa de imagen de contenedor.
- Para simplificar la prueba, el esquema se crea con `synchronize` de TypeORM; en un sistema productivo se usarían migraciones.

---

## Uso de IA

El proyecto se desarrolló con **Claude (Anthropic)** como asistente de programación: planificación de la arquitectura y del cronograma, generación de código y tests, y diagnóstico de errores (configuración de Jest, módulos ES en Lambda, entorno Docker/Windows, etc.). Las decisiones de arquitectura, la revisión del código, la ejecución de pruebas y la validación del flujo de pago contra el sandbox se hicieron de forma iterativa, con un PR por cada funcionalidad.
