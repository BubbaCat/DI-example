import 'reflect-metadata';

import type { IUser, CreateUserDto } from '../../domain/user';
import { Controller, Get, Post, Delete, Body, Param, Put } from '../../core';
import { UserService } from '../../application/services';

// ─────────────────────────────────────────────────────────────
// UserController — HTTP-обработчик для /users.
//
// SRP: только трансляция HTTP ↔ UserService.
// Контроллер не содержит бизнес-логику.
// ─────────────────────────────────────────────────────────────
//localhost:3000/api/v1/users/:id/

@Controller('/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('/')
  async getAll(): Promise<IUser[]> {
    return this.userService.getAllUsers();
  }

  @Get('/:id')
  async getById(@Param('id') id: string): Promise<IUser | null> {
    return this.userService.getUser(id);
  }

  @Post('/')
  async create(@Body() body: CreateUserDto): Promise<IUser> {
    return this.userService.createUser(body);
  }

  @Post('/:id/notify')
  async notify(
    @Param('id') id: string,
    @Body() body: { message: string },
  ): Promise<{ success: boolean }> {
    await this.userService.notifyUser(id, body.message);
    return { success: true };
  }

  @Delete('/:id')
  async remove(@Param('id') id: string): Promise<{ success: boolean }> {
    await this.userService.deleteUser(id);
    return { success: true };
  }

  @Put('/:id/:params/:info')
  async updateUser(@Param('id') id: string, @Param('params') params: string): Promise<{ success: boolean }> {
    await this.userService.getUser(id);
    return { success: true };
  }
}
