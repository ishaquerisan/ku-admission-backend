import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Permission } from './models/permission.model';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectModel(Permission)
    private readonly permissionModel: typeof Permission,
  ) {}

  async findAll() {
    const permissions = await this.permissionModel.findAll({
      order: [
        ['module', 'ASC'],
        ['action', 'ASC'],
      ],
    });

    return permissions.map((p) => ({
      publicId: p.publicId,
      name: p.name,
      code: p.code,
      module: p.module,
      action: p.action,
      description: p.description,
    }));
  }
}
