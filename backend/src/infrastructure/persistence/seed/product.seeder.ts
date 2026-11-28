import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { SEED_PRODUCTS } from './products.seed-data';

/** Inserta los productos de ejemplo al arrancar, solo si la tabla está vacía. */
@Injectable()
export class ProductSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProductSeeder.name);

  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repo: Repository<ProductOrmEntity>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const count = await this.repo.count();
    if (count > 0) return;
    await this.repo.save(this.repo.create(SEED_PRODUCTS));
    this.logger.log(`Seeded ${SEED_PRODUCTS.length} products`);
  }
}
