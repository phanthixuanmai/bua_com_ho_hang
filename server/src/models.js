import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const optionSchema = new Schema({ label: { type: String, required: true, maxlength: 240 }, move: { type: String, required: true }, level: { type: String, enum: ['tot', 'on', 'do'], required: true }, reaction: { type: String, required: true, maxlength: 500 } }, { _id: false });
const questionSchema = new Schema({ tier: { type: Number, required: true, min: 1, max: 5, index: true }, askers: { type: [String], required: true }, text: { type: String, required: true, maxlength: 600 }, duplicateKey: { type: String, select: false }, contentReviewed: { type: Boolean, default: false }, options: { type: [optionSchema], required: true, validate: v => v.length === 4 }, lang: { type: String, default: 'vi' }, active: { type: Boolean, default: true, index: true }, stats: { shown: { type: Number, default: 0 }, outcomeTot: { type: Number, default: 0 }, outcomeOn: { type: Number, default: 0 }, outcomeDo: { type: Number, default: 0 }, timeouts: { type: Number, default: 0 } } }, { timestamps: true });
questionSchema.index({ text: 1 }, { unique: true });
questionSchema.index({ duplicateKey: 1 }, { unique: true, partialFilterExpression: { duplicateKey: { $type: 'string' } } });
const relativeSchema = new Schema({ key: { type: String, unique: true }, name: String, personality: String, goodMove: String, badMove: String, addressStyle: String, active: { type: Boolean, default: true } }, { timestamps: true });
const moveSchema = new Schema({ key: { type: String, unique: true }, label: String, cooldownSeconds: Number, nhonMessage: String }, { timestamps: true });
const cosmeticSchema = new Schema({ category: { type: String, enum: ['toc', 'da', 'ao', 'phukien'], index: true }, key: { type: String, unique: true }, name: String, svg: String, unlock: { type: String, enum: ['free', 'ad'] }, active: { type: Boolean, default: true } }, { timestamps: true });
const badWordSchema = new Schema({ word: { type: String, unique: true }, lang: { type: String, default: 'vi' } });
const settingsSchema = new Schema({ tiers: [{ tier: Number, seconds: Number, askersMin: Number, askersMax: Number, questionsCount: Number }], hearts: Number, grandmaSeconds: Number, version: Number });
const gameSessionSchema = new Schema({ sessionId: { type: String, required: true, unique: true }, lang: { type: String, default: 'vi' }, tierReached: { type: Number, min: 1, max: 5 }, questionsAnswered: { type: Number, min: 0 }, score: { type: Number, min: 0 }, durationSeconds: { type: Number, min: 0 }, endedBy: { type: String, enum: ['hetTim', 'thoat'] }, nickname: { type: String, maxlength: 80 }, replayed: { type: Boolean, default: false } }, { timestamps: true, versionKey: false });
const adEventSchema = new Schema({ type: { type: String, enum: ['reviveRequested', 'reviveCompleted', 'doubleRequested', 'doubleCompleted', 'cosmeticUnlockRequested', 'cosmeticUnlockCompleted'], required: true }, sessionId: { type: String, required: true } }, { timestamps: true });
const adConfigSchema = new Schema({ key: { type: String, unique: true, default: 'default' }, title: { type: String, required: true, maxlength: 100, default: 'Một nhịp nghỉ vui vẻ' }, message: { type: String, required: true, maxlength: 240, default: 'Quảng cáo minh họa — chưa có nội dung thương mại.' }, durationSeconds: { type: Number, required: true, min: 1, max: 60, default: 3 } }, { timestamps: true });
const adminUserSchema = new Schema({ email: { type: String, unique: true, required: true, lowercase: true }, passwordHash: { type: String, required: true }, role: { type: String, enum: ['admin', 'editor'], default: 'editor' } }, { timestamps: true });

export const Question = model('Question', questionSchema);
export const Relative = model('Relative', relativeSchema);
export const Move = model('Move', moveSchema);
export const Cosmetic = model('Cosmetic', cosmeticSchema);
export const BadWord = model('BadWord', badWordSchema);
export const Settings = model('Settings', settingsSchema);
export const GameSession = model('GameSession', gameSessionSchema);
export const AdEvent = model('AdEvent', adEventSchema);
export const AdConfig = model('AdConfig', adConfigSchema);
export const AdminUser = model('AdminUser', adminUserSchema);
