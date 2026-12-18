import type { DialogueScript } from './types';

/**
 * Story dialogue for "Hành Trình Nghệ Nhân Miyako".
 * Voices follow the existing NPC chit-chat: chị Nhã / chị Nhi call the player "em",
 * anh Hoàng is casual ("Ê"), Mo Mo barks, Bột meows and talks about "xí nghiệp".
 * `{name}` is the player's name.
 */
export const STORY_DIALOGUES: Record<string, DialogueScript> = {
  // ============================================================ Chương 1
  c1_l1_intro: {
    id: 'c1_l1_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nha',
        text: 'Ơ, {name} tới rồi đó hả? Chị là Nhã, người trông khu vườn này. Studio có nhắn trước là hôm nay sẽ có một bạn học việc mới.',
        next: 'b',
      },
      b: {
        speaker: 'chi_nha',
        text: 'Ở Miyako Home, ai mới vào cũng bắt đầu từ những việc nhỏ. Việc đầu tiên của em: tối rồi mà mấy bé Koi chưa ăn gì, đang đói meo luôn.',
        next: 'c',
      },
      c: {
        speaker: 'chi_nha',
        text: 'Em ra sàn gỗ cạnh hồ, đứng sát mép nước rồi bấm E để rắc thức ăn nha. Nhẹ tay thôi, tụi nhỏ dạn người lắm.',
        choices: [
          { label: 'Dạ, để em ra cho cá ăn liền!', highlight: true },
          { label: 'Hồ có mấy bé Koi vậy chị?', next: 'd' },
        ],
      },
      d: {
        speaker: 'chi_nha',
        text: 'Sáu bé: Kohaku, Yamabuki, Tancho, Showa, Sanke và Hi Utsuri. Cho ăn đều tay thì bé nào cũng có phần. Đi đi em!',
      },
    },
  },
  c1_l1_outro: {
    id: 'c1_l1_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nha',
        text: 'Thấy chưa, tụi nhỏ quẫy đuôi cảm ơn em kìa! Hồi xưa Cô Chủ cũng hay đứng đúng chỗ đó cho cá ăn mỗi tối.',
        next: 'b',
      },
      b: {
        speaker: 'chi_nha',
        text: 'Cô Chủ là người lập ra Miyako Home. Cô đi khắp nơi sưu tầm mùi hương, rồi ghi hết vào một cuốn sổ gọi là Sổ Hương 12 Cung.',
        choices: [
          { label: 'Cuốn sổ đó giờ ở đâu vậy chị?', next: 'c', highlight: true },
        ],
      },
      c: {
        speaker: 'chi_nha',
        text: 'Có một đêm mưa bão, cửa sổ Studio bật tung, mấy trang sổ bay đi đâu mất. Từ đó tới giờ chưa ai tìm lại được.',
        next: 'd',
      },
      d: {
        speaker: 'chi_nha',
        text: 'À mà nãy anh Hoàng bên xe giao hàng tìm em đó. Hình như anh ấy lại làm rơi thứ gì rồi. Em qua chỗ chiếc bán tải đỏ xem sao nha.',
      },
    },
  },
  c1_l2_intro: {
    id: 'c1_l2_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Ê {name}! May quá có người. Mình vừa xếp hàng lên xe thì rơi mất một gói nhỏ gói giấy kraft, buộc dây gai.',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Gói đó không có trong danh sách đơn, mà ngoài bìa chỉ ghi đúng mấy chữ: "Gửi người học việc tiếp theo". Lạ ghê.',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Mình nghi Mo Mo tha đi rồi. Cái tật thấy gì buộc dây là ngậm chạy liền. Bạn ra chỗ Mo Mo hay nằm ngủ coi giúp mình với!',
        choices: [
          { label: 'Để mình đi tìm Mo Mo!', highlight: true },
          { label: '"Người học việc tiếp theo"… là mình hả?', next: 'd' },
        ],
      },
      d: {
        speaker: 'hoang',
        text: 'Thì Studio đâu còn ai mới ngoài bạn! Tìm được rồi mở ra coi là biết liền.',
      },
    },
  },
  c1_l2_outro: {
    id: 'c1_l2_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Tìm được rồi hả? Hên ghê! Mở ra coi đi, mình cũng tò mò quá trời.',
        next: 'b',
      },
      b: {
        speaker: 'so_huong',
        text: 'Bên trong là một trang giấy cũ, mép đã ngả vàng, nét chữ nghiêng nghiêng: "Gửi người học việc sẽ đến sau tôi…"',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Trời đất, trang Sổ Hương của Cô Chủ nè! Vậy là mấy trang thất lạc vẫn còn đâu đây quanh Studio.',
        next: 'd',
      },
      d: {
        speaker: 'hoang',
        text: 'Bạn giữ đi, nó viết cho bạn mà. Giờ vào Studio đi, Hướng dẫn viên đang chờ bạn pha bình đầu tiên đó!',
        choices: [{ label: 'Vào Studio thôi!', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c1_l3_intro: {
    id: 'c1_l3_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Chào mừng {name} vào Studio! Chị Nhã báo trước rồi: bạn học việc mới, cho cá ăn khéo, còn tìm được cả trang sổ đầu tiên. Ấn tượng ghê!',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Bài học hôm nay là bình tinh dầu khuếch tán đầu tay. Hôm nay bạn mới mở được ngăn Tươi Mát trên kệ, mấy ngăn kia sẽ mở dần khi bạn lên tay nghề.',
        next: 'c',
      },
      c: {
        speaker: 'guide',
        text: 'Đầu tiên chọn 3 lọ lên khay, sau đó ra Bàn Pha Chế rót ít nhất 5 giọt, cuối cùng cắm que rồi bấm Hoàn Tất. Có gì cứ bấm F gọi mình nha!',
        choices: [
          { label: 'Đưa mình tới Kệ Tinh Dầu', effects: [{ type: 'action', action: 'go_shelf' }], highlight: true },
          { label: 'Mình tự đi xem trước' },
        ],
      },
    },
  },
  c1_l3_outro: {
    id: 'c1_l3_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Bình đầu tay ra lò rồi! Nhìn màu tinh dầu trong bình kìa, đúng chất mùi hương của {name}.',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Từ hôm nay bạn là Thợ Phối của Miyako Home. Kệ Hoa Cỏ và Gỗ & Rêu đã mở cho bạn rồi đó.',
        next: 'c',
      },
      c: {
        speaker: 'so_huong',
        text: 'Chương 1 khép lại. Trang sổ đầu tiên nằm yên trong túi bạn, như đang chờ những trang tiếp theo.',
      },
    },
  },

  // ============================================================ Chương 2
  c2_l4_intro: {
    id: 'c2_l4_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Thợ Phối {name}! Giờ tới bài học quan trọng nhất của nghề: Tháp Hương.',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Hương Đầu (Top) là thứ người ta ngửi thấy trước tiên, thường là cam chanh, lá xanh. Hương Giữa (Heart) là linh hồn của bình, thường là hoa. Hương Cuối (Base) là gỗ, nhựa thơm, xạ hương, giúp mùi bám lâu.',
        next: 'c',
      },
      c: {
        speaker: 'guide',
        text: 'Thử pha một bình đủ cả ba tầng nha. Khi Bàn Pha Chế chấm Tháp Hương từ 80 điểm là đạt.',
        choices: [
          { label: 'Tới Kệ Tinh Dầu chọn đủ 3 tầng', effects: [{ type: 'action', action: 'go_shelf' }], highlight: true },
          { label: 'Tầng nào nên nhiều giọt nhất?', next: 'd' },
        ],
      },
      d: {
        speaker: 'guide',
        text: 'Mẹo nhỏ: đừng để Hương Đầu chiếm quá nửa số giọt, và nhớ luôn có ít nhất một nốt Cuối. Bàn Pha Chế sẽ gợi ý thêm khi bạn rót.',
      },
    },
  },
  c2_l4_outro: {
    id: 'c2_l4_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Tháp Hương cân quá trời! Bạn đã hiểu vì sao một bình thơm lâu không chỉ nhờ nhiều giọt.',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Nghe nói chị Nhi ngoài vườn đang cần nhờ một Thợ Phối. Ra ghế xích đu bên hồ gặp chị ấy nha.',
        choices: [{ label: 'Ra vườn gặp chị Nhi', effects: [{ type: 'action', action: 'exit_studio' }], highlight: true }, { label: 'Lát nữa mình ra' }],
      },
    },
  },
  c2_l5_intro: {
    id: 'c2_l5_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nhi',
        text: 'A, {name} đây rồi! Chị nghe Hướng dẫn viên khen em pha Tháp Hương giỏi lắm nè.',
        next: 'b',
      },
      b: {
        speaker: 'chi_nhi',
        text: 'Tối nào chị cũng ra ghế xích đu này ngồi với Bột. Mà gió hồ hơi tanh mùi nước, chị muốn có một bình hương dịu dịu, thơm mùi hoa, để ngồi thư giãn.',
        next: 'c',
      },
      c: {
        speaker: 'chi_nhi',
        text: 'Em pha giúp chị một bình có nốt Hoa Cỏ, êm và hài hòa (điểm tổng từ 70 trở lên) nha. Xong rồi mang ra đây cho chị ngửi thử!',
        choices: [
          { label: 'Dạ, em vào Studio pha liền!', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true },
          { label: 'Chị thích hoa gì nhất ạ?', next: 'd' },
        ],
      },
      d: {
        speaker: 'chi_nhi',
        text: 'Hoa nhài với hoa lê trắng! Mà em cứ phối theo gu mình, chị tin em.',
      },
    },
  },
  c2_l5_outro: {
    id: 'c2_l5_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nhi',
        text: 'Thơm quá đi! Dịu mà không ngấy, đúng mùi chị muốn ngửi mỗi tối luôn.',
        next: 'b',
      },
      b: {
        speaker: 'chi_nhi',
        text: 'Mà nè, em hỏi thăm Bột giùm chị nha. Mai Bột đi làm buổi đầu tiên, tối giờ cứ đi qua đi lại lo lắng hoài.',
      },
    },
  },
  c2_l6_intro: {
    id: 'c2_l6_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'bot',
        text: 'Meo~ {name}… mai Bột chính thức vào xí nghiệp rồi. Lần đầu đi làm, Bột hồi hộp quá trời.',
        next: 'b',
      },
      b: {
        speaker: 'bot',
        text: 'Chị Nhi nói làm việc phải tập trung. Mà Bột cứ ngửi thấy mùi cá là quên hết việc. Bạn pha giùm Bột một bình giúp tỉnh táo được hông?',
        next: 'c',
      },
      c: {
        speaker: 'bot',
        text: 'Bàn làm việc của Bột nhỏ xíu à, nên chỉ cần 3 que thôi. Có mùi gỗ nữa nha, ngửi gỗ Bột thấy vững bụng lắm. Meo!',
        choices: [{ label: 'Để mình pha cho Bột!', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }, { label: 'Bột cố lên nha!' }],
      },
    },
  },
  c2_l6_outro: {
    id: 'c2_l6_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'bot',
        text: 'Meo meo! Mùi gỗ này làm Bột thấy mình như mèo văn phòng thứ thiệt luôn. Cảm ơn {name} nhiều!',
        next: 'b',
      },
      b: {
        speaker: 'bot',
        text: 'À, quà cảm ơn nè. Hôm trước Bột cào đệm ghế xích đu thì thấy tờ giấy này kẹt bên trong. Có chữ viết tay nhìn giống chữ trong trang sổ của bạn.',
        next: 'c',
      },
      c: {
        speaker: 'so_huong',
        text: 'Trang 2: "Hương Đầu là lời chào, Hương Giữa là câu chuyện, Hương Cuối là điều người ta còn nhớ khi đã rời đi."',
        next: 'd',
      },
      d: {
        speaker: 'so_huong',
        text: 'Chương 2 khép lại. Bạn giờ là Chuyên Viên Hương, và đủ 48 lọ tinh dầu đã sẵn sàng.',
      },
    },
  },

  // ============================================================ Chương 3
  c3_l7_intro: {
    id: 'c3_l7_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Chuyên Viên {name} ơi, có đơn thật rồi nè! Một boutique gần đây đặt mùi hương chào khách cho mấy ngày cuối tuần.',
        next: 'b',
      },
      b: {
        speaker: 'khach',
        text: '"Shop tụi mình nhỏ, nhiều ánh nắng, khách trẻ. Mình muốn khách vừa bước vào là thấy tươi tỉnh, kiểu cam chanh hay trà xanh, thêm chút ngọt nhẹ cho dễ thương."',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Mình bật chế độ Đơn Hàng ở Bàn Pha Chế cho bạn rồi đó. Từ 60 điểm là được 1 sao, 90 điểm trở lên là 3 sao, khách sẽ nhớ mặt luôn!',
        choices: [{ label: 'Nhận đơn, vào Studio!', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c3_l7_outro: {
    id: 'c3_l7_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'khach',
        text: '"Mới bày bình được một buổi sáng mà khách hỏi mùi gì quá trời. Cảm ơn Miyako Home nhiều nha!"',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Đơn đầu tiên trót lọt! Còn mấy đơn nữa đang chờ, khi nào rảnh ra xe gặp mình nha.',
      },
    },
  },
  c3_l8_intro: {
    id: 'c3_l8_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Đơn số hai nè: một văn phòng làm việc kiểu tối giản, cả team toàn dân chạy deadline.',
        next: 'b',
      },
      b: {
        speaker: 'khach',
        text: '"Tụi mình cần mùi giúp tỉnh táo mà không gắt, đừng ngọt, đặt cạnh bàn làm việc. Mấy mùi trà, thảo mộc hay gỗ tuyết tùng là hợp."',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Gợi ý nhỏ: bàn làm việc thì 3 que là vừa. Chúc may mắn!',
        choices: [{ label: 'Vào Studio làm đơn', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c3_l8_outro: {
    id: 'c3_l8_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'khach',
        text: '"Tuần này cả team họp ít cáu hơn hẳn, chắc nhờ cái bình nhỏ ở góc phòng."',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Còn đơn cuối của đợt này, nghe nói khách này đặc biệt lắm. Ra xe nghe mình kể nha!',
      },
    },
  },
  c3_l9_intro: {
    id: 'c3_l9_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Đơn này từ một thư viện nhỏ có góc lounge đọc sách. Chủ thư viện nói là quen Cô Chủ từ hồi xưa lắm.',
        next: 'b',
      },
      b: {
        speaker: 'khach',
        text: '"Tôi muốn giữ lại mùi của những chiều mưa: yên tĩnh, hơi ẩm, nhưng vẫn ấm. Hồi đó cô ấy từng pha cho tôi một bình như vậy."',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Gợi ý từ mình nè: nốt nước, rêu, gỗ khô và 5 que. Phần còn lại là tay nghề của bạn.',
        choices: [{ label: 'Vào Studio làm đơn', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c3_l9_outro: {
    id: 'c3_l9_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'khach',
        text: '"Đúng là mùi chiều mưa năm đó. Tôi gửi kèm một thứ mà cô ấy nhờ tôi giữ hộ, dặn là chờ đến khi có người pha được mùi này thì đưa."',
        next: 'b',
      },
      b: {
        speaker: 'so_huong',
        text: 'Trang 3: "Khi pha cho người khác, đừng hỏi họ thích mùi gì. Hãy hỏi họ muốn cảm thấy thế nào."',
        next: 'c',
      },
      c: {
        speaker: 'so_huong',
        text: 'Chương 3 khép lại. Ba trang sổ đã về tay bạn, và chúng bắt đầu nhắc đến mười hai cung hoàng đạo.',
      },
    },
  },

  // ============================================================ Chương 4
  c4_l10_intro: {
    id: 'c4_l10_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Nghệ Nhân {name}! Mình đọc lại ba trang sổ của bạn rồi. Cô Chủ tin rằng ai cũng có một "dấu hương bản mệnh" gắn với cung hoàng đạo của mình.',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Studio có bộ sưu tập 12 Cung dựa trên đúng ý tưởng đó. Trả lời mình vài câu về gu mùi và không gian sống, mình sẽ tìm ra cung của bạn.',
        choices: [
          { label: 'Bắt đầu tìm dấu hương của mình', effects: [{ type: 'action', action: 'open_onboarding' }], highlight: true },
          { label: 'Để mình dạo một vòng đã' },
        ],
      },
    },
  },
  c4_l10_outro: {
    id: 'c4_l10_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Vậy là bạn đã biết dấu hương bản mệnh của mình rồi. Trùng hợp ghê, trang sổ tiếp theo cũng nói về chuyện này.',
      },
    },
  },
  c4_l11_intro: {
    id: 'c4_l11_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Biết cung của mình là một chuyện, tự tay pha ra nó lại là chuyện khác. Thử pha một bình mà Studio nhận ra đúng cung bản mệnh của bạn nha.',
        choices: [
          { label: 'Đặt sẵn công thức cung của mình lên bàn', effects: [{ type: 'action', action: 'apply_own_zodiac' }], highlight: true },
          { label: 'Mình muốn tự phối từ đầu', effects: [{ type: 'action', action: 'go_shelf' }] },
        ],
      },
    },
  },
  c4_l11_outro: {
    id: 'c4_l11_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: 'Studio đã nhận ra cung của bạn! Một mùi hương vừa đúng với bạn vừa đúng với tinh thần Cô Chủ để lại.',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Chị Nhã nhắn là có chuyện muốn kể với bạn ngoài vườn đó. Ra gặp chị ấy nha.',
      },
    },
  },
  c4_l12_intro: {
    id: 'c4_l12_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nha',
        text: '{name} nè, chị hỏi thật: em có biết vì sao Cô Chủ làm cái Bàn Trưng Bày chung trong Studio không?',
        next: 'b',
      },
      b: {
        speaker: 'chi_nha',
        text: 'Cô nói mùi hương chỉ trọn vẹn khi có người khác ngửi thấy. Em vào Studio thả tim 2 bình của mọi người đi, ai cũng vui khi được khen.',
        next: 'c',
      },
      c: {
        speaker: 'chi_nha',
        text: 'Mà nè, mấy hôm nay Mo Mo cứ đào đào chỗ góc hồ hoài. Xong việc thì em ghé coi Mo Mo đang giấu gì nha.',
        choices: [{ label: 'Vào Studio thả tim mọi người', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c4_l12_outro: {
    id: 'c4_l12_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'momo',
        text: 'Gâu gâu! {name} tới rồi! Mo Mo canh cái này lâu lắm rồi đó, chờ đúng người thơm thơm tới mới đưa!',
        next: 'b',
      },
      b: {
        speaker: 'so_huong',
        text: 'Mo Mo đẩy ra một hộp thiếc nhỏ dính đất. Bên trong là trang 4: "Lửa cho dũng khí, Đất cho bình yên, Khí cho tự do, Nước cho cảm xúc."',
        next: 'c',
      },
      c: {
        speaker: 'momo',
        text: 'Gâu! Còn một trang cuối nữa, mà Mo Mo đánh hơi khắp nơi rồi vẫn không thấy. Chắc trang đó chưa được viết ra đâu!',
        next: 'd',
      },
      d: {
        speaker: 'so_huong',
        text: 'Chương 4 khép lại. Đêm Giáng Sinh đang đến gần, và cả khu vườn bắt đầu treo đèn.',
      },
    },
  },

  // ============================================================ Chương 5
  c5_l13_intro: {
    id: 'c5_l13_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Mùa lễ tới là đơn dồn dập luôn! Đơn lớn đầu tiên: một penthouse mở tiệc Giáng Sinh, khách đông, phòng rộng.',
        next: 'b',
      },
      b: {
        speaker: 'khach',
        text: '"Tôi muốn khách bước vào là thấy ấm, như có lò sưởi: hổ phách, gia vị, chút vani. Phòng lớn nên mùi phải đủ lan."',
        next: 'c',
      },
      c: {
        speaker: 'hoang',
        text: 'Đơn này khó hơn nha: phải từ 70 điểm. Nhớ là phòng lớn thì cắm 7 que mới đủ phủ.',
        choices: [{ label: 'Vào Studio làm đơn', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c5_l13_outro: {
    id: 'c5_l13_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'khach',
        text: '"Khách khen phòng thơm như mùa đông ở châu Âu. Năm sau tôi đặt tiếp!"',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Còn một đơn trước đêm hội. Ra xe nha!',
      },
    },
  },
  c5_l14_intro: {
    id: 'c5_l14_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'hoang',
        text: 'Đơn cuối năm: một khu nghỉ dưỡng muốn tặng khách một đêm thư giãn sau mùa lễ bận rộn.',
        next: 'b',
      },
      b: {
        speaker: 'khach',
        text: '"Chuẩn spa: oải hương, hoa phấn dịu, trà trắng, một chút nhựa trầm. Khách nằm xuống là muốn ngủ ngay."',
        choices: [{ label: 'Vào Studio làm đơn', effects: [{ type: 'action', action: 'enter_studio' }], highlight: true }],
      },
    },
  },
  c5_l14_outro: {
    id: 'c5_l14_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'khach',
        text: '"Khách ngủ ngon tới mức trễ giờ ăn sáng. Lời khen đẹp nhất của một spa đó!"',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Hết đơn rồi! Giờ chỉ còn đêm hội thôi. Hướng dẫn viên đang chờ bạn trong Studio đó.',
      },
    },
  },
  c5_l15_intro: {
    id: 'c5_l15_intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'guide',
        text: '{name}, mọi người đang chuẩn bị Đêm Hội Hương ngoài vườn. Theo lệ của Cô Chủ, mỗi năm Nghệ Nhân giỏi nhất sẽ mang tới một mùi hương "chữ ký".',
        next: 'b',
      },
      b: {
        speaker: 'guide',
        text: 'Năm nay người đó là bạn. Pha một bình nói lên chính bạn, điểm tổng từ 85 trở lên, rồi mang ra vườn cho chị Nhã.',
        next: 'c',
      },
      c: {
        speaker: 'so_huong',
        text: 'Trang cuối của Sổ Hương vẫn để trống. Có lẽ nó đang chờ đúng mùi hương này.',
        choices: [{ label: 'Bắt đầu pha bình chữ ký', effects: [{ type: 'action', action: 'go_shelf' }], highlight: true }],
      },
    },
  },
  c5_l15_outro: {
    id: 'c5_l15_outro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'chi_nha',
        text: 'Mọi người ơi, Nghệ Nhân của năm nay tới rồi nè! {name}, em mở nắp bình cho cả vườn cùng ngửi đi.',
        next: 'b',
      },
      b: {
        speaker: 'hoang',
        text: 'Trời ơi thơm! Năm sau mình xin chở bình này đi giao đầu tiên nha.',
        next: 'c',
      },
      c: {
        speaker: 'chi_nhi',
        text: 'Chị với Bột sẽ ngồi xích đu ngửi tới sáng luôn.',
        next: 'd',
      },
      d: {
        speaker: 'bot',
        text: 'Meo~ Ngày mai Bột sẽ kể cho cả xí nghiệp nghe là Bột quen Nghệ Nhân Miyako!',
        next: 'e',
      },
      e: {
        speaker: 'momo',
        text: 'Gâu gâu gâu! (Mo Mo chạy ba vòng quanh hồ để ăn mừng)',
        next: 'f',
      },
      f: {
        speaker: 'so_huong',
        text: 'Bạn mở Sổ Hương ra trang cuối. Giấy vẫn trắng, nhưng mùi hương của bạn đã thấm vào từng thớ giấy. Trang 5: "Dấu Hương Của Bạn".',
        next: 'g',
      },
      g: {
        speaker: 'chi_nha',
        text: 'Cô Chủ mà ở đây chắc vui lắm. Chúc mừng em, Nghệ Nhân Miyako. Studio này từ giờ cũng là nhà của em.',
        choices: [
          { label: 'Xem lại Sổ Hương', effects: [{ type: 'action', action: 'open_journal' }], highlight: true },
          { label: 'Cảm ơn mọi người!' },
        ],
      },
    },
  },
};
