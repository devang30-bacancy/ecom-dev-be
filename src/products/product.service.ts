import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product, ProductStatus } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Category } from '../categories/category.entity';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  async create(createProductDto: CreateProductDto, sellerId: string): Promise<Product> {
    const category = await this.categoryRepository.findOne({
      where: { id: createProductDto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (!category.isActive) {
      throw new BadRequestException('Cannot create product in inactive category');
    }

    const product = this.productRepository.create({
      ...createProductDto,
      sellerId,
      status: ProductStatus.PENDING,
    });

    return this.productRepository.save(product);
  }

  async findAllPublic(): Promise<Product[]> {
    return this.productRepository.find({
      where: {
        status: ProductStatus.APPROVED,
        isActive: true,
      },
      relations: ['category', 'seller'],
      order: { createdAt: 'DESC' },
    });
  }

  async findAllForAdmin(): Promise<Product[]> {
    return this.productRepository.find({
      relations: ['category', 'seller'],
      order: { createdAt: 'DESC' },
    });
  }

  async findBySeller(sellerId: string): Promise<Product[]> {
    return this.productRepository.find({
      where: { sellerId },
      relations: ['category'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    return this.productRepository.find({
      where: {
        categoryId,
        status: ProductStatus.APPROVED,
        isActive: true,
      },
      relations: ['category', 'seller'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, isPublic = false): Promise<Product> {
    const where: any = { id };
    
    if (isPublic) {
      where.status = ProductStatus.APPROVED;
      where.isActive = true;
    }

    const product = await this.productRepository.findOne({
      where,
      relations: ['category', 'seller'],
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto, sellerId: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You can only update your own products');
    }

    if (updateProductDto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: updateProductDto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }

    Object.assign(product, updateProductDto);
    
    if (updateProductDto.price || updateProductDto.stock || updateProductDto.name) {
      product.status = ProductStatus.PENDING;
    }

    return this.productRepository.save(product);
  }

  async approve(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    product.status = ProductStatus.APPROVED;
    return this.productRepository.save(product);
  }

  async reject(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    product.status = ProductStatus.REJECTED;
    return this.productRepository.save(product);
  }

  async toggleStatus(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    product.isActive = !product.isActive;
    return this.productRepository.save(product);
  }

  async search(query: string): Promise<Product[]> {
    return this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.seller', 'seller')
      .where('product.status = :status', { status: ProductStatus.APPROVED })
      .andWhere('product.isActive = :isActive', { isActive: true })
      .andWhere(
        '(product.name ILIKE :query OR product.description ILIKE :query)',
        { query: `%${query}%` },
      )
      .orderBy('product.createdAt', 'DESC')
      .getMany();
  }

  async remove(id: string, sellerId: string): Promise<void> {
    const product = await this.productRepository.findOne({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('You can only delete your own products');
    }

    await this.productRepository.remove(product);
  }
}



