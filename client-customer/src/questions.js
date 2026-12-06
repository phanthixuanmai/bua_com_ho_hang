const questionLines = [
  [
    1,
    [
      "diHai"
    ],
    "{ten} ăn cơm chưa con? Lại đây dì gắp cho miếng này.",
    "doiChuDe",
    "Dạ món dì nấu lúc nào cũng ngon, dì gắp cho con thêm một miếng nữa đi ạ.",
    "Dạ con đang ăn đây dì.",
    "Hỏi dì cách nấu món ăn.",
    "Đổi chủ đề sang món ăn."
  ],
  [
    1,
    [
      "bacCa"
    ],
    "{ten} dạo này học hành thế nào rồi? Có môn nào thú vị không?",
    "cuoiTru",
    "Dạ cũng có mấy môn hay lắm bác. Hồi trước bác thích học môn gì ạ?",
    "Dạ cũng bình thường ạ.",
    "Kể một chuyện vui ở trường.",
    "Hỏi bác về thời đi học."
  ],
  [
    1,
    [
      "coBa"
    ],
    "Hôm nay con đi từ nhà đến đây có xa không? Đường có đông không?",
    "cuoiTru",
    "Dạ cũng hơi đông, may mà đến nơi được ăn món ngon của cô.",
    "Dạ cũng không xa lắm cô.",
    "Kể chuyện đường phố.",
    "Khen món ăn trên bàn."
  ],
  [
    1,
    [
      "chuTu"
    ],
    "{ten} suốt ngày dùng điện thoại, có biết trò gì hay chỉ chú không?",
    "ngheDienThoai",
    "Dạ để con chỉ chú một trò, nhưng chú phải hứa không chơi giỏi hơn con nhé!",
    "Dạ cũng có vài trò vui ạ.",
    "Hướng dẫn chú một tính năng điện thoại.",
    "Giả vờ nghe điện thoại."
  ],
  [
    1,
    [
      "emHo"
    ],
    "Anh/chị ơi, bánh này ai mua vậy? Em ăn thêm được không?",
    "gapThucAn",
    "Được chứ, em lấy đi, anh/chị lấy cho em thêm nhé!",
    "Ừ, em ăn đi.",
    "Đưa em cái bánh.",
    "Gắp thức ăn cho em."
  ],
  [
    1,
    [
      "baNoi"
    ],
    "{ten} ăn thêm đi con, món này bà chuẩn bị từ sáng đấy.",
    "hoiNguoc",
    "Dạ, con ăn thêm một chút để bà vui ạ.",
    "Dạ con cảm ơn bà.",
    "Khen bà nấu ăn ngon.",
    "Chủ động gắp thức ăn cho bà."
  ],
  [
    1,
    [
      "bacCa"
    ],
    "Dạo này công việc của con có bận lắm không?",
    "cuoiTru",
    "Dạ cũng có lúc bận, nhưng con vẫn sắp xếp được ạ. Còn công việc của bác thế nào?",
    "Dạ cũng bình thường bác ạ.",
    "Kể một chuyện vui trong ngày.",
    "Hỏi bác về sở thích."
  ],
  [
    1,
    [
      "diHai"
    ],
    "Món này dì mới học cách nấu đấy, con thấy thế nào?",
    "gapThucAn",
    "Dạ ngon lắm dì, dì chỉ con cách làm với ạ.",
    "Dạ ngon ạ.",
    "Xin thêm món ăn.",
    "Khen cách trình bày món ăn."
  ],
  [
    1,
    [
      "coBa"
    ],
    "Ăn xong cả nhà chụp một tấm hình nhé, lâu rồi mới đông đủ.",
    "cuoiTru",
    "Dạ được ạ, để con sắp xếp mọi người đứng cho đẹp.",
    "Dạ, cô chụp giúp con nhé.",
    "Chủ động cầm điện thoại chụp.",
    "Rủ mọi người chụp ảnh trước bàn ăn."
  ],
  [
    2,
    [
      "chuTu"
    ],
    "Nào {ten}, lâu rồi mới gặp, nâng ly với chú một cái!",
    "ngheDienThoai",
    "Dạ con xin phép nâng ly nước ngọt chúc cả nhà vui vẻ ạ!",
    "Dạ con chúc chú thật nhiều niềm vui ạ.",
    "Chúc cả bàn một câu.",
    "Giả vờ nghe điện thoại."
  ],
  [
    2,
    [
      "bacCa"
    ],
    "Đi làm có vui không con? Có gặp được nhiều người thú vị không?",
    "cuoiTru",
    "Dạ có ạ, mà con nghĩ những buổi gặp gia đình thế này còn vui hơn. Bác đi làm có gặp chuyện gì vui không?",
    "Dạ cũng có nhiều chuyện vui bác ạ.",
    "Kể một câu chuyện hài.",
    "Hỏi ngược về công việc của bác."
  ],
  [
    2,
    [
      "coBa"
    ],
    "Sao con ăn ít thế? Món này ngon lắm, lấy thêm đi!",
    "hoiNguoc",
    "Dạ con thích món này lắm, cô gắp cho con một ít nhé.",
    "Dạ con đang thưởng thức đây cô.",
    "Khen món cô nấu.",
    "Gắp thức ăn cho người bên cạnh."
  ],
  [
    2,
    [
      "diHai"
    ],
    "Cuối tuần con thường làm gì? Có đi đâu chơi không?",
    "doiChuDe",
    "Dạ con hay tìm chỗ mới để khám phá. Dì có địa điểm nào hay giới thiệu con với!",
    "Dạ con thường nghỉ ngơi ở nhà ạ.",
    "Hỏi dì về chuyến đi gần nhất.",
    "Đổi chủ đề sang du lịch."
  ],
  [
    2,
    [
      "emHo"
    ],
    "Anh/chị chơi game gì vậy? Có trò nào cho em chơi chung không?",
    "hoiNguoc",
    "Có chứ, để anh/chị chỉ em một trò chơi nhé!",
    "Để lát nữa anh/chị chỉ em.",
    "Rủ em chơi cùng.",
    "Đưa em một món đồ chơi."
  ],
  [
    2,
    [
      "bacCa"
    ],
    "Lâu rồi con chưa về quê, lần sau nhớ về sớm nhé!",
    "hoiNguoc",
    "Dạ, lần sau con sẽ sắp xếp về sớm để phụ bác chuẩn bị bữa cơm.",
    "Dạ, con sẽ cố gắng ạ.",
    "Hỏi chuyện ở quê.",
    "Kể một kỷ niệm vui hồi nhỏ."
  ],
  [
    2,
    [
      "coBa"
    ],
    "Dạo này con thích làm gì lúc rảnh? Có sở thích mới không?",
    "hoiNguoc",
    "Dạ con đang thử một sở thích mới, cô có sở thích nào muốn giới thiệu cho con không?",
    "Dạ con vẫn thích những việc bình thường thôi cô.",
    "Hỏi về sở thích của cô.",
    "Khen món ăn của cô."
  ],
  [
    2,
    [
      "chuTu"
    ],
    "Hồi nhỏ con có nhớ mỗi lần về đây là chạy đi chơi khắp nhà không?",
    "doiChuDe",
    "Dạ nhớ chứ chú, hồi đó vui thật. Chú còn nhớ trò nào vui nữa không?",
    "Dạ con nhớ mang máng ạ.",
    "Nhờ chú kể thêm chuyện cũ.",
    "Đổi sang chuyện ăn uống."
  ],
  [
    2,
    [
      "baNoi"
    ],
    "Lâu rồi cả nhà mới ngồi đông đủ thế này, vui không con?",
    "cuoiTru",
    "Dạ vui lắm bà, lần sau mình lại tổ chức như thế này nhé!",
    "Dạ vui ạ.",
    "Mời cả nhà chụp ảnh.",
    "Ngồi cạnh bà trò chuyện."
  ],
  [
    3,
    [
      "bacCa"
    ],
    "{ten} có dự định gì thú vị trong thời gian tới không?",
    "doiChuDe",
    "Dạ con đang có vài kế hoạch, bác có kinh nghiệm gì hay chia sẻ cho con với ạ.",
    "Dạ con đang suy nghĩ thêm ạ.",
    "Hỏi về dự định của bác.",
    "Chuyển sang chuyện du lịch."
  ],
  [
    3,
    [
      "diHai"
    ],
    "Con nhà dì mới học được món ăn mới, hôm nào dì bảo nó làm cho cả nhà ăn nhé?",
    "gapThucAn",
    "Hay quá dì, vậy hôm đó con xin làm phụ bếp nhé!",
    "Dạ, nghe hấp dẫn quá dì.",
    "Xin công thức món ăn.",
    "Khen khả năng nấu ăn của dì."
  ],
  [
    3,
    [
      "coBa"
    ],
    "Con còn nhớ cô Năm không? Hôm trước cô ấy có hỏi thăm con đấy.",
    "hoiNguoc",
    "Dạ con nhớ chứ cô, lâu rồi chưa gặp. Cô Năm dạo này có hay về đây không?",
    "Dạ con nhớ ạ.",
    "Hỏi thêm chuyện họ hàng.",
    "Gắp thức ăn và mời cô."
  ],
  [
    3,
    [
      "chuTu"
    ],
    "Lát nữa ăn xong phụ chú dọn bàn nhé, đông người nên hơi nhiều việc.",
    "cuoiTru",
    "Dạ được chú, để con phụ chú thu dọn.",
    "Dạ, lát nữa con xem còn việc gì nhé.",
    "Chủ động thu dọn một phần bàn ăn.",
    "Nhờ người khác cùng dọn."
  ],
  [
    3,
    [
      "bacCa"
    ],
    "{ten} biết cách kết nối điện thoại với tivi không? Chỉ bác với.",
    "doiChuDe",
    "Dạ biết ạ, để con hướng dẫn bác từng bước nhé.",
    "Dạ con thử xem được không ạ.",
    "Hỏi bác muốn xem chương trình gì.",
    "Chuyển sang nói về chương trình truyền hình."
  ],
  [
    3,
    [
      "coBa"
    ],
    "Chụp xong tấm này rồi, con xem giúp cô tấm nào đẹp nhất nhé!",
    "cuoiTru",
    "Dạ tấm này đẹp nhất, mọi người đều cười rất tự nhiên.",
    "Dạ tấm nào cũng đẹp cô ạ.",
    "Chủ động chỉnh góc chụp.",
    "Nhờ mọi người chụp thêm một tấm."
  ],
  [
    3,
    [
      "diHai"
    ],
    "Con thích món nào nhất trên bàn? Dì làm nhiều món quá mà chưa biết con thích món nào.",
    "hoiNguoc",
    "Dạ món nào cũng ngon, nhưng món này đúng gu con nhất!",
    "Dạ con thích món nào cũng được ạ.",
    "Khen từng món.",
    "Hỏi dì món nào mất nhiều thời gian chuẩn bị nhất."
  ],
  [
    3,
    [
      "chuTu"
    ],
    "Nào, bật bài nhạc nào vui vui cho cả nhà nghe đi con!",
    "ngheDienThoai",
    "Dạ để con chọn bài cả nhà cùng hát được nhé!",
    "Dạ chú thích nghe thể loại nào ạ?",
    "Nhường chú chọn bài.",
    "Giả vờ nghe điện thoại."
  ],
  [
    3,
    [
      "emHo",
      "bacCa"
    ],
    "Anh/chị chơi với em đi! — {ten}, cháu chỉ em nó chơi trò gì vui nhé!",
    "hoiNguoc",
    "Dạ, để con tổ chức một trò chơi cho cả nhà luôn ạ!",
    "Dạ lát nữa con chơi với em.",
    "Rủ cả bàn chơi trò đoán chữ.",
    "Đưa em cái bánh rồi hẹn chơi sau."
  ],
  [
    4,
    [
      "bacCa",
      "diHai"
    ],
    "{ten}, ăn thêm món này đi, bác thấy con chưa thử. / Đúng rồi, món dì làm đấy!",
    "hoiNguoc",
    "Dạ để con thử món dì trước, rồi con xin bác thêm món kia nhé!",
    "Dạ con cảm ơn cả hai ạ.",
    "Khen món của cả hai.",
    "Chia thức ăn và gắp cho từng người."
  ],
  [
    4,
    [
      "coBa",
      "chuTu"
    ],
    "Con hát một bài đi, lâu rồi cô chưa nghe! / Đúng đấy, chú mở nhạc rồi!",
    "cuoiTru",
    "Dạ vậy cả nhà hát cùng con nhé, một mình con ngại lắm!",
    "Dạ để con chọn bài dễ hát ạ.",
    "Rủ cả nhà hát karaoke.",
    "Nhờ chú chọn bài."
  ],
  [
    4,
    [
      "emHo",
      "diHai"
    ],
    "Anh/chị chụp ảnh với em đi! / Đúng rồi, chụp thêm tấm cả nhà nào!",
    "cuoiTru",
    "Dạ để con chụp cho em trước, rồi mình chụp cả nhà nhé!",
    "Dạ được ạ.",
    "Chủ động làm người chụp ảnh.",
    "Đưa em bánh rồi hẹn chụp sau."
  ],
  [
    4,
    [
      "bacCa",
      "chuTu"
    ],
    "Con xem giúp bác cái điện thoại này với. / Tiện thể chỉ chú cách gửi ảnh vào nhóm gia đình luôn!",
    "cuoiTru",
    "Dạ để con hướng dẫn từng người, xong mình tạo luôn album ảnh gia đình nhé!",
    "Dạ để con xem thử ạ.",
    "Hướng dẫn từng người một.",
    "Đổi sang chuyện ảnh gia đình."
  ],
  [
    4,
    [
      "coBa",
      "diHai"
    ],
    "Món cô làm hôm nay có ngon không con? / Thế món dì nấu thì sao?",
    "hoiNguoc",
    "Dạ mỗi người có một món sở trường riêng, con phải ăn thử cả hai mới nhận xét được!",
    "Dạ món nào cũng ngon ạ.",
    "Khen hương vị từng món.",
    "Xin công thức của cả hai."
  ],
  [
    4,
    [
      "emHo",
      "bacCa"
    ],
    "Anh/chị chơi với em đi! / {ten}, con có trò nào để cả nhà chơi chung không?",
    "cuoiTru",
    "Dạ có ạ, mình chơi trò đoán chữ nhé bác!",
    "Dạ để con nghĩ một trò ạ.",
    "Tổ chức trò chơi chung.",
    "Đưa em bánh để em chờ một chút."
  ],
  [
    4,
    [
      "chuTu",
      "diHai"
    ],
    "Hồi nhỏ {ten} thích chơi ở sân nhà chú lắm! / Thế còn nhớ món dì hay làm ngày đó không?",
    "hoiNguoc",
    "Dạ nhớ chứ, chú kể tiếp đi, còn dì chỉ con làm lại món đó nhé!",
    "Dạ con nhớ một chút ạ.",
    "Hỏi thêm kỷ niệm.",
    "Gắp thức ăn cho cả hai."
  ],
  [
    4,
    [
      "bacCa",
      "coBa"
    ],
    "Tết này nhà mình nên đi đâu chơi nhỉ? / Hay tổ chức một buổi ăn uống nữa?",
    "hoiNguoc",
    "Dạ mình làm cả hai đi ạ, vừa đi chơi vừa có bữa cơm sum họp!",
    "Dạ ý kiến nào cũng hay ạ.",
    "Đề xuất một địa điểm chung.",
    "Hỏi ý kiến những người khác."
  ],
  [
    4,
    [
      "caBan"
    ],
    "Ăn xong ai phụ dọn bàn nào? {ten} có ý kiến gì không?",
    "hoiNguoc",
    "Dạ con nhận phần thu dọn bát đũa, mọi người phụ con một chút nhé!",
    "Dạ để con xem còn việc gì cần làm ạ.",
    "Chủ động phân chia công việc.",
    "Bắt đầu thu dọn ngay."
  ],
  [
    5,
    [
      "caBan"
    ],
    "{ten}, cuối tuần này nhà mình nên đi đâu chơi? Con nghĩ địa điểm nào?",
    "doiChuDe",
    "Dạ con đề xuất một chuyến đi gần nhà, mọi người cùng góp ý nhé!",
    "Dạ để cả nhà cùng chọn ạ.",
    "Hỏi từng người thích đi đâu.",
    "Đổi chủ đề sang món tráng miệng."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Nếu được chọn một món để cả nhà cùng ăn mỗi tuần, {ten} sẽ chọn món gì?",
    "gapThucAn",
    "Dạ món nào bà và mọi người cùng thích là con chọn ạ!",
    "Dạ món nào cũng được ạ.",
    "Đề xuất món ăn chung.",
    "Hỏi món yêu thích của từng người."
  ],
  [
    5,
    [
      "caBan"
    ],
    "{ten}, kể một chuyện vui cho cả nhà nghe đi!",
    "doiChuDe",
    "Dạ con có một chuyện vui, nhưng phải có người phụ họa thì mới hay!",
    "Dạ để con nhớ lại một chút ạ.",
    "Nhờ chú Tư kể chuyện trước.",
    "Chuyển sang hỏi bà nội chuyện ngày xưa."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Nào, mọi người tập trung lại! {ten} đứng giữa nhé, chụp một tấm thật đẹp!",
    "hoiNguoc",
    "Dạ được ạ, nhưng con muốn bà nội đứng giữa để cả nhà chụp cùng bà!",
    "Dạ mọi người đứng gần nhau một chút nhé!",
    "Chủ động sắp xếp vị trí.",
    "Nhận nhiệm vụ chụp ảnh."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Tối nay cả nhà chơi trò gì? {ten} nghĩ trò đi!",
    "cuoiTru",
    "Dạ chơi đoán chữ, ai thua phải kể một chuyện vui!",
    "Dạ mình chơi trò nào đơn giản thôi ạ.",
    "Đề xuất trò chơi tập thể.",
    "Nhờ em họ chọn trò chơi."
  ],
  [
    5,
    [
      "caBan"
    ],
    "{ten}, con nhớ món nào bà thường nấu nhất không?",
    "hoiNguoc",
    "Dạ con nhớ món bà nấu nhất, nhất là lúc cả nhà cùng ngồi ăn!",
    "Dạ món nào bà nấu con cũng nhớ ạ.",
    "Hỏi bà về công thức.",
    "Gắp thêm thức ăn cho bà."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Ngày mai ai phụ chuẩn bị bữa cơm? {ten} nhận nhiệm vụ gì nào?",
    "hoiNguoc",
    "Dạ con nhận phần đi chợ hoặc chuẩn bị nguyên liệu, mọi người phân công thêm cho con nhé!",
    "Dạ mọi người giao việc gì con làm việc đó ạ.",
    "Chủ động chia việc.",
    "Đề nghị cùng nhau chuẩn bị."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Trong những lần họp mặt gia đình, {ten} nhớ nhất lần nào?",
    "doiChuDe",
    "Dạ lần nào cũng vui, nhưng những lần cả nhà đông đủ thế này là con nhớ nhất!",
    "Dạ con phải suy nghĩ một chút ạ.",
    "Nhờ mọi người kể trước.",
    "Chuyển sang xem ảnh cũ."
  ],
  [
    5,
    [
      "caBan"
    ],
    "Thế {ten}, điều gì làm con thích nhất trong những buổi sum họp gia đình?",
    "cuoiTru",
    "Dạ được ngồi ăn cùng mọi người, nghe mọi người kể chuyện và cười đùa như thế này ạ!",
    "Dạ con thích không khí cả nhà đông đủ ạ.",
    "Mời bà nội phát biểu.",
    "Nâng ly nước chúc cả nhà vui vẻ."
  ]
];

function moveForLabel(label) {
  if (/đổi chủ đề/i.test(label)) return 'doiChuDe';
  if (/đi vệ sinh|chui xuống/i.test(label)) return 'diVeSinh';
  if (/điện thoại/i.test(label)) return 'ngheDienThoai';
  if (/hỏi/i.test(label)) return 'hoiNguoc';
  if (/cười|chụp ảnh/i.test(label)) return 'cuoiTru';
  if (/lờ đi|từ chối/i.test(label)) return 'doiChuDe';
  if (/dạ|cảm ơn|để con/i.test(label)) return 'cuoiTru';
  if (/mời|gắp|món|bánh|trái cây/i.test(label)) return 'gapThucAn';
  return 'gapThucAn';
}

export const fallbackQuestions = questionLines.map(([tier, askers, text, preferred, good, okay, tactic, evade], index) => {
  const labels = [good, okay, tactic, evade];
  if (/hỏi|bác thích|cô thích|dì thích|hỏi thêm/i.test(good)) preferred = 'hoiNguoc';
  else if (/điện thoại|hướng dẫn/i.test(good)) preferred = 'ngheDienThoai';
  else if (/món|gắp|ăn thêm|bánh|trái cây|nước ngọt|bà nấu|bà chuẩn bị|phụ bếp|xin công thức/i.test(good)) preferred = 'gapThucAn';
  else if (/chụp|hát|trò chơi|dọn|sắp xếp|chọn bài|tổ chức|phân chia|đề xuất|chơi cùng/i.test(good)) preferred = 'cuoiTru';
  return {
    _id: `offline-${tier}-${index + 1}`,
    tier,
    askers,
    text,
    lang: 'vi',
    options: labels.map((label, optionIndex) => ({
      label,
      move: optionIndex === 0 ? preferred : moveForLabel(label),
      level: optionIndex === 0 ? 'tot' : optionIndex === 1 ? 'on' : 'do',
      reaction: optionIndex === 0 ? 'Cả nhà bật cười, câu chuyện dịu lại.' : optionIndex === 1 ? 'Mọi người gật gù rồi tiếp tục bữa cơm.' : 'Người hỏi nhìn bạn, câu chuyện vẫn còn tiếp.'
    }))
  };
});

export const fallbackConfig = {
  advertisement: { title: 'Một nhịp nghỉ vui vẻ', message: 'Quảng cáo minh họa — chưa có nội dung thương mại.', durationSeconds: 3 },
  settings: { hearts: 3, grandmaSeconds: 5, tiers: [7, 6, 5.5, 5, 4].map((seconds, i) => ({ tier: i + 1, seconds, askersMin: i < 2 ? 1 : i === 2 ? 1 : i === 3 ? 2 : 6, askersMax: i < 2 ? 1 : i === 2 ? 2 : i === 3 ? 2 : 6, questionsCount: 9 })) },
  relatives: [
    { key: 'bacCa', name: 'Bác Cả', personality: 'Hay hỏi chuyện công việc, kể chuyện vườn nhà.', goodMove: 'hoiNguoc', badMove: 'cuoiTru', addressStyle: 'con' },
    { key: 'coBa', name: 'Cô Ba', personality: 'Thích chia sẻ món ngon và chuyện người quen.', goodMove: 'gapThucAn', badMove: 'doiChuDe', addressStyle: 'con' },
    { key: 'chuTu', name: 'Chú Tư', personality: 'Hay mời nâng ly nước và kể chuyện vui.', goodMove: 'ngheDienThoai', badMove: 'doiChuDe', addressStyle: 'con' },
    { key: 'diHai', name: 'Dì Hai', personality: 'Luôn nhớ gắp thêm món ngon cho cả nhà.', goodMove: 'gapThucAn', badMove: 'cuoiTru', addressStyle: 'con' },
    { key: 'emHo', name: 'Em họ', personality: 'Nhiều năng lượng, thích trò chơi và bánh ngọt.', goodMove: 'gapThucAn', badMove: 'doiChuDe', addressStyle: 'anh/chị' },
    { key: 'baNoi', name: 'Bà nội', personality: 'Quan tâm con cháu, thích cả nhà quây quần bên mâm cơm.', goodMove: 'gapThucAn', badMove: 'doiChuDe', addressStyle: 'con' },
    { key: 'caBan', name: 'Cả bàn', personality: 'Đồng thanh rủ nhau kể chuyện và chụp ảnh.', goodMove: 'cuoiTru', badMove: 'diVeSinh', addressStyle: 'con' }
  ],
  moves: [
    { key: 'doiChuDe', label: 'Đổi chủ đề', nhonMessage: 'Ủa món này ai nấu ngon vậy?' },
    { key: 'gapThucAn', label: 'Gắp thức ăn', nhonMessage: 'Món này phải ăn lúc còn nóng!' },
    { key: 'ngheDienThoai', label: 'Nghe điện thoại', nhonMessage: 'A lô, con nghe đây ạ!' },
    { key: 'hoiNguoc', label: 'Hỏi ngược', nhonMessage: 'Thế còn bác/dì thì sao ạ?' },
    { key: 'cuoiTru', label: 'Cười trừ', nhonMessage: 'Dạ… con xin phép cười một chút ạ.' },
    { key: 'diVeSinh', label: 'Đi vệ sinh', nhonMessage: 'Con quay lại ngay ạ!' }
  ],
  badWords: ['đồ ngu','óc chó','khốn nạn','đm','địt','đéo','vcl','cặc','lồn','buồi','mẹ mày','con đĩ','đĩ điếm','mất dạy','vô dụng','đần độn','rác rưởi','súc vật','béo','mập','lùn','xấu xí','vô sinh','ung thư','bệnh hoạn']
};
