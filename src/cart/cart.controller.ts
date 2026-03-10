import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('cart')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CUSTOMER)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@Request() req: any) {
    return this.cartService.getCart(req.user.id);
  }

  @Post('add')
  addToCart(@Request() req: any, @Body() dto: AddToCartDto) {
    return this.cartService.addItem(req.user.id, dto.productId, dto.quantity);
  }

  @Patch('update')
  updateCart(@Request() req: any, @Body() dto: UpdateCartDto) {
    return this.cartService.updateItem(
      req.user.id,
      dto.productId,
      dto.quantity,
    );
  }

  @Delete('remove/:productId')
  removeFromCart(
    @Request() req: any,
    @Param('productId') productId: string,
  ) {
    return this.cartService.removeItem(req.user.id, productId);
  }

  @Delete('clear')
  clearCart(@Request() req: any) {
    return this.cartService.clearCart(req.user.id);
  }
}
