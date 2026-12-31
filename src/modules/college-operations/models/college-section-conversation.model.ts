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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { College } from '../../colleges/models/college.model';
import { User } from '../../users/models/user.model';
import { Application } from '../../applications/models/application.model';
import { DefectMemo } from '../../admission-confirmation/models/defect-memo.model';
import { SpotAdmissionSession } from './spot-admission-session.model';
import {
  ConversationCategory,
  ConversationPriority,
  ConversationStatus,
} from './college-operations.enums';
import { CollegeSectionMessage } from './college-section-message.model';

@Table({ tableName: 'college_section_conversations', underscored: true, timestamps: true })
export class CollegeSectionConversation extends Model<CollegeSectionConversation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'conversation_code', type: DataType.STRING(80), allowNull: false })
  conversationCode: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  collegeId: number | null;

  @ForeignKey(() => User)
  @Column({ field: 'recipient_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  recipientUserId: number | null;

  @Column({ field: 'section_name', type: DataType.STRING(120), allowNull: false })
  sectionName: string;

  @Default(ConversationCategory.GENERAL_ENQUIRY)
  @Column({
    type: DataType.ENUM(...Object.values(ConversationCategory)),
    allowNull: false,
  })
  category: ConversationCategory;

  @Default(ConversationPriority.NORMAL)
  @Column({
    type: DataType.ENUM(...Object.values(ConversationPriority)),
    allowNull: false,
  })
  priority: ConversationPriority;

  @Column({ type: DataType.STRING(255), allowNull: false })
  subject: string;

  @ForeignKey(() => Application)
  @Column({ field: 'linked_application_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  linkedApplicationId: number | null;

  @ForeignKey(() => DefectMemo)
  @Column({ field: 'linked_defect_memo_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  linkedDefectMemoId: number | null;

  @ForeignKey(() => SpotAdmissionSession)
  @Column({ field: 'linked_spot_session_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  linkedSpotSessionId: number | null;

  @Default(ConversationStatus.AWAITING_SECTION)
  @Column({
    type: DataType.ENUM(...Object.values(ConversationStatus)),
    allowNull: false,
  })
  status: ConversationStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  createdBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'last_message_at', type: DataType.DATE, allowNull: false })
  lastMessageAt: Date;

  @Default(false)
  @Column({ field: 'unread_by_college', type: DataType.BOOLEAN, allowNull: false })
  unreadByCollege: boolean;

  @Default(true)
  @Column({ field: 'unread_by_section', type: DataType.BOOLEAN, allowNull: false })
  unreadBySection: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => College)
  college: College | null;

  @BelongsTo(() => User, 'recipientUserId')
  recipientUser: User | null;

  @HasMany(() => CollegeSectionMessage)
  messages: CollegeSectionMessage[];
}
