import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { User } from '../../users/models/user.model';
import { StudentAddress } from './student-address.model';

export enum StudentGender {
  FEMALE = 'FEMALE',
  MALE = 'MALE',
  TRANSGENDER = 'TRANSGENDER',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY',
}

@Table({ tableName: 'student_profiles', underscored: true, timestamps: true })
export class StudentProfile extends Model<StudentProfile> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @Column({ field: 'full_name', type: DataType.STRING(150), allowNull: false })
  fullName: string;

  @Column({ field: 'date_of_birth', type: DataType.DATEONLY, allowNull: true })
  dateOfBirth: string | null;

  @Column({
    type: DataType.ENUM(...Object.values(StudentGender)),
    allowNull: true,
  })
  gender: StudentGender | null;

  @Default('Indian')
  @Column({ type: DataType.STRING(80), allowNull: true })
  nationality: string | null;

  @Column({ field: 'place_of_birth', type: DataType.STRING(120), allowNull: true })
  placeOfBirth: string | null;

  @Column({ field: 'alternate_mobile', type: DataType.STRING(20), allowNull: true })
  alternateMobile: string | null;

  @Column({ field: 'guardian_name', type: DataType.STRING(150), allowNull: true })
  guardianName: string | null;

  @Column({ field: 'guardian_mobile', type: DataType.STRING(20), allowNull: true })
  guardianMobile: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => User)
  user: User;

  @HasMany(() => StudentAddress)
  addresses: StudentAddress[];
}
