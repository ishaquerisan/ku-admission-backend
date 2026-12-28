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
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { ExaminationScheme } from '../../education-boards/models/examination-scheme.model';
import { AcademicStream } from '../../academic-streams/models/academic-stream.model';

export enum MappingStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

@Table({ tableName: 'board_streams', underscored: true, timestamps: true })
export class BoardStream extends Model<BoardStream> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ExaminationScheme)
  @Column({ field: 'examination_scheme_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  examinationSchemeId: number;

  @ForeignKey(() => AcademicStream)
  @Column({ field: 'academic_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicStreamId: number;

  @Column({ field: 'board_stream_code', type: DataType.STRING(50), allowNull: true })
  boardStreamCode: string | null;

  @Column({ field: 'board_stream_name', type: DataType.STRING(150), allowNull: true })
  boardStreamName: string | null;

  @Default(MappingStatus.ACTIVE)
  @Column({ type: DataType.ENUM(...Object.values(MappingStatus)), allowNull: false })
  status: MappingStatus;

  @Default(0)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ExaminationScheme)
  scheme: ExaminationScheme;

  @BelongsTo(() => AcademicStream)
  stream: AcademicStream;
}
