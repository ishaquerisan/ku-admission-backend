import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { StudentProfile } from './student-profile.model';

export enum AddressType {
  COMMUNICATION = 'COMMUNICATION',
  PERMANENT = 'PERMANENT',
}

@Table({ tableName: 'student_addresses', underscored: true, timestamps: true })
export class StudentAddress extends Model<StudentAddress> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => StudentProfile)
  @Column({ field: 'student_profile_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  studentProfileId: number;

  @Column({
    field: 'address_type',
    type: DataType.ENUM(...Object.values(AddressType)),
    allowNull: false,
  })
  addressType: AddressType;

  @Column({ field: 'address_line_1', type: DataType.STRING(255), allowNull: false })
  addressLine1: string;

  @Column({ field: 'address_line_2', type: DataType.STRING(255), allowNull: true })
  addressLine2: string | null;

  @Column({ type: DataType.STRING(120), allowNull: true })
  locality: string | null;

  @Column({ field: 'post_office', type: DataType.STRING(120), allowNull: true })
  postOffice: string | null;

  @Column({ field: 'pin_code', type: DataType.STRING(16), allowNull: false })
  pinCode: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  district: string;

  @Default('Kerala')
  @Column({ type: DataType.STRING(100), allowNull: false })
  state: string;

  @Default('IN')
  @Column({ field: 'country_code', type: DataType.STRING(8), allowNull: false })
  countryCode: string;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => StudentProfile)
  studentProfile: StudentProfile;
}
