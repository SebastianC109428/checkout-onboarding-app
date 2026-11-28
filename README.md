# Checkout Onboarding App

SPA de compra de un producto con pago con tarjeta (sandbox de pasarela de pagos), datos de entrega, resumen, estado final y actualización de stock.

## Estructura

```
backend/    API NestJS (arquitectura hexagonal, Ports & Adapters, ROP)
frontend/   SPA React + Redux Toolkit (mobile first)
infra/      Infraestructura como código (AWS CDK)
```

## Correr en local

```bash
docker compose up -d          # PostgreSQL en localhost:5433
cd backend && cp .env.example .env && npm install && npm run start:dev
cd frontend && npm install && npm run dev
```

## Modelo de datos

_Pendiente._

## API

_Pendiente: URL de Swagger / colección Postman._

## Cobertura de tests

_Pendiente: resultados de Jest (backend y frontend)._

## Despliegue

_Pendiente: URLs en AWS._

## Uso de IA

_Pendiente._
