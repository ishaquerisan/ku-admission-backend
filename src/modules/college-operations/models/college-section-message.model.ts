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
import { CollegeSectionConversation } from './college-section-conversation.model';
import { User } from '../../users/models/user.model';
import { MessageSenderSide } from './college-operations.enums';

@Table({ tableName: 'college_section_messages', underscored: true, timestamps: true })
export class CollegeSectionMessage extends Model<CollegeSectionMessage> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CollegeSectionConversation)
  @Column({ field: 'conversation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  conversationId: number;

  @ForeignKey(() => User)
  @Column({ field: 'sender_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  senderUserId: number;

  @Column({
    field: 'sender_side',
    type: DataType.ENUM(...Object.values(MessageSenderSide)),
    allowNull: false,
  })
  senderSide: MessageSenderSide;

  @Column({ type: DataType.TEXT, allowNull: false })
  body: string;

  @Default(false)
  @Column({ field: 'is_internal_section_note', type: DataType.BOOLEAN, allowNull: false })
  isInternalSectionNote: boolean;

  @Column({ field: 'attachment_reference', type: DataType.STRING(500), allowNull: true })
  attachmentReference: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'sent_at', type: DataType.DATE, allowNull: false })
  sentAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => CollegeSectionConversation)
  conversation: CollegeSectionConversation;

  @BelongsTo(() => User)
  sender: User;
}
