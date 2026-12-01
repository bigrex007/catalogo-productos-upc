import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { JwtSecretValidator } from './jwt-secret';

@Module({
  // No default secret on JwtModule: the secret comes from JwtSecretValidator (JWT_SECRET).
  imports: [TypeOrmModule.forFeature([User]), JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard, JwtSecretValidator],
  // Feature modules (products, categories) protect their routes with these guards.
  exports: [JwtModule, JwtAuthGuard, RolesGuard, JwtSecretValidator],
})
export class AuthModule {}
