import 'dotenv/config';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Sequelize, QueryTypes } from 'sequelize';

async function bootstrapSuperAdmin(): Promise<void> {
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;
  const fullName =
    process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim() || 'University Super Admin';
  const mobile = process.env.BOOTSTRAP_SUPER_ADMIN_MOBILE?.trim() || null;

  if (!email || !password) {
    console.error(
      'Missing BOOTSTRAP_SUPER_ADMIN_EMAIL or BOOTSTRAP_SUPER_ADMIN_PASSWORD in environment.',
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error(
      'BOOTSTRAP_SUPER_ADMIN_PASSWORD must be at least 10 characters long.',
    );
    process.exit(1);
  }

  const sequelize = new Sequelize(
    process.env.DB_NAME || 'ku_admission_portal',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      dialect: 'mysql',
      logging: false,
    },
  );

  try {
    await sequelize.authenticate();

    const roles = await sequelize.query<{ id: number }>(
      'SELECT id FROM roles WHERE code = :code LIMIT 1',
      {
        replacements: { code: 'SUPER_ADMIN' },
        type: QueryTypes.SELECT,
      },
    );

    if (roles.length === 0) {
      throw new Error(
        'SUPER_ADMIN role not found. Run `npm run db:migrate` and `npm run db:seed` first.',
      );
    }

    const superAdminRoleId = roles[0].id;

    const existingUsers = await sequelize.query<{ id: number }>(
      'SELECT id FROM users WHERE email = :email LIMIT 1',
      {
        replacements: { email },
        type: QueryTypes.SELECT,
      },
    );

    let userId: number;
    if (existingUsers.length > 0) {
      userId = existingUsers[0].id;
      console.log(`Super admin user already exists for ${email}. Ensuring role assignment.`);
    } else {
      const passwordHash = await bcrypt.hash(password, 12);
      const publicId = crypto.randomUUID();
      await sequelize.query(
        `INSERT INTO users (public_id, full_name, email, mobile, password_hash, status, email_verified_at, created_at, updated_at)
         VALUES (:publicId, :fullName, :email, :mobile, :passwordHash, 'ACTIVE', NOW(), NOW(), NOW())`,
        {
          replacements: { publicId, fullName, email, mobile, passwordHash },
        },
      );
      const created = await sequelize.query<{ id: number }>(
        'SELECT id FROM users WHERE public_id = :publicId LIMIT 1',
        {
          replacements: { publicId },
          type: QueryTypes.SELECT,
        },
      );
      userId = created[0].id;
      console.log(`Created super admin user for ${email} (public_id: ${publicId}).`);
    }

    const existingMapping = await sequelize.query<{ id: number }>(
      'SELECT id FROM user_roles WHERE user_id = :userId AND role_id = :roleId LIMIT 1',
      {
        replacements: { userId, roleId: superAdminRoleId },
        type: QueryTypes.SELECT,
      },
    );

    if (existingMapping.length === 0) {
      await sequelize.query(
        'INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES (:userId, :roleId, NOW())',
        { replacements: { userId, roleId: superAdminRoleId } },
      );
      console.log('Assigned SUPER_ADMIN role successfully.');
    } else {
      console.log('SUPER_ADMIN role already assigned.');
    }
  } finally {
    await sequelize.close();
  }
}

bootstrapSuperAdmin().catch((err: unknown) => {
  console.error(
    'Failed to bootstrap super admin:',
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
