import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Question, Relative, Move, Cosmetic, BadWord, Settings, AdConfig, AdminUser } from './src/models.js';
import { questionInput, questionDuplicateKey } from './src/validation.js';
import { fallbackQuestions } from '../client-customer/src/questions.js';

if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error('Cần MONGODB_URI, ADMIN_EMAIL và ADMIN_PASSWORD trong server/.env.');
if (process.env.ADMIN_PASSWORD.length < 12 || /replace-this|change-me|password123/i.test(process.env.ADMIN_PASSWORD)) throw new Error('ADMIN_PASSWORD phải là mật khẩu riêng, mạnh, tối thiểu 12 ký tự; không dùng mật khẩu mặc định.');
await mongoose.connect(process.env.MONGODB_URI);
for (const question of fallbackQuestions) {
  const parsed = questionInput.parse({ ...question, lang: 'vi', active: true, contentReviewed: true });
  await Question.updateOne({ text: question.text }, { $set: { tier: parsed.tier, askers: parsed.askers, text: parsed.text, duplicateKey: questionDuplicateKey(parsed.text), contentReviewed: true, options: parsed.options, lang: parsed.lang, active: true } }, { upsert: true });
}

const relatives = [
  ['bacCa','Bác Cả','Công việc, lương','hoiNguoc','cuoiTru','con'], ['coBa','Cô Ba','Cưới xin, người quen','gapThucAn','doiChuDe','con'],
  ['chuTu','Chú Tư','Mời nâng ly, chuyện cũ','ngheDienThoai','doiChuDe','con'], ['diHai','Dì Hai','So sánh nhẹ, ép ăn thêm','gapThucAn','ngheDienThoai','con'],
  ['emHo','Em họ','Trêu đùa thân thiện','gapThucAn','doiChuDe','anh/chị'], ['baNoi','Bà nội','Quan tâm con cháu, thích cả nhà quây quần bên mâm cơm','gapThucAn','doiChuDe','con'], ['caBan','Cả bàn','Câu hỏi tổng hợp','hoiNguoc','diVeSinh','con']
];
for (const [key,name,personality,goodMove,badMove,addressStyle] of relatives) await Relative.updateOne({ key }, { $set: { key,name,personality,goodMove,badMove,addressStyle,active:true } }, { upsert:true });
const moves = [['doiChuDe','Đổi chủ đề',12,'Ủa món này ai nấu ngon vậy?'],['gapThucAn','Gắp thức ăn',10,'Món này phải ăn lúc còn nóng!'],['ngheDienThoai','Nghe điện thoại',18,'A lô, con nghe đây ạ!'],['hoiNguoc','Hỏi ngược',14,'Thế còn bác/dì thì sao ạ?'],['cuoiTru','Cười trừ',8,'Dạ… con xin phép cười một chút ạ.'],['diVeSinh','Đi vệ sinh',20,'Con quay lại ngay ạ!']];
for (const [key,label,cooldownSeconds,nhonMessage] of moves) await Move.updateOne({ key }, { $set: { key,label,cooldownSeconds,nhonMessage } }, { upsert:true });
const tiers = [{tier:1,seconds:7,askersMin:1,askersMax:1,questionsCount:9},{tier:2,seconds:6,askersMin:1,askersMax:1,questionsCount:9},{tier:3,seconds:5.5,askersMin:1,askersMax:2,questionsCount:9},{tier:4,seconds:5,askersMin:2,askersMax:2,questionsCount:9},{tier:5,seconds:4,askersMin:6,askersMax:6,questionsCount:9}];
await Settings.updateOne({}, { $set: { tiers, hearts:3, grandmaSeconds:5, version:1 } }, { upsert:true });
await AdConfig.updateOne({ key: 'default' }, { $setOnInsert: { key: 'default', title: 'Một nhịp nghỉ vui vẻ', message: 'Quảng cáo minh họa — chưa có nội dung thương mại.', durationSeconds: 3 } }, { upsert: true });
const colors = ['#f6c9a5','#eeb88c','#d89a70','#b87550','#87543c']; const hairs = ['#2e201b','#4d3022','#814d2b','#201b19','#a87745','#d3ad72']; const shirts = ['#e76f51','#2a9d8f','#457b9d','#e9c46a','#9b5de5','#f28482','#84a59d','#f4a261'];
const cosmetics = [...hairs.map((color,i)=>['toc',`toc-${i+1}`,`Tóc ${i+1}`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${color}" d="M9 30Q8 5 32 7q24-1 23 23v12h-9V27q-14 7-28 0v15H9z"/></svg>`]),...colors.map((color,i)=>['da',`da-${i+1}`,`Tông da ${i+1}`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="${color}"/></svg>`]),...shirts.map((color,i)=>['ao',`ao-${i+1}`,`Áo ${i+1}`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${color}" d="m20 8 12 6 12-6 13 12-8 9-5-5v32H20V24l-5 5-8-9z"/></svg>`]),...['Không','Kính','Nón','Khẩu trang','Kẹp tóc'].map((name,i)=>['phukien',`phukien-${i}`,name,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${i===0?2:12+i}" fill="#f4a261"/></svg>`])];
for (const [category,key,name,svg] of cosmetics) await Cosmetic.updateOne({ key }, { $set: { category,key,name,svg,unlock:'free',active:true } }, { upsert:true });
const banned = ['đồ ngu','óc chó','khốn nạn','đm','địt','đéo','vcl','cặc','lồn','buồi','mẹ mày','con đĩ','đĩ điếm','chết tiệt','thằng ngu','con ngu','mất dạy','vô dụng','đần độn','rác rưởi','súc vật','đồ điên','khùng','béo','mập','lùn','xấu xí','vô sinh','ung thư','ly dị','bệnh hoạn'];
for (const word of banned) await BadWord.updateOne({ word }, { $setOnInsert: { word,lang:'vi' } }, { upsert:true });
const email = process.env.ADMIN_EMAIL.toLowerCase();
await AdminUser.updateOne({ email }, { $setOnInsert: { email,role:'admin',passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12) } }, { upsert:true });
const counts = await Question.aggregate([{ $match:{active:true} },{ $group:{_id:'$tier',count:{$sum:1}} }]);
for (let tier=1;tier<=5;tier++) if ((counts.find(x=>x._id===tier)?.count ?? 0)<9) throw new Error(`Seed chưa đủ 9 câu ở tầng ${tier}.`);
console.log(`Seed hoàn tất: ${await Question.countDocuments()} câu hỏi, ${await Relative.countDocuments()} họ hàng, ${await Move.countDocuments()} chiêu.`);
await mongoose.disconnect();
