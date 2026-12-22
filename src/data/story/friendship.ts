import type { GiftReaction } from '../../engine/friendship';
import type { DialogueNode, DialogueScript, SpeakerId, StoryNpcId } from './types';

/**
 * Friendship stories (hearts 2, 4, 5) and what each NPC says to a gift. Voices follow
 * dialogues.ts. `{name}` is the player, `{gift}` the diffuser's name.
 */
type Line = string | [speaker: SpeakerId, text: string];

function script(npc: StoryNpcId, heart: number, lines: Line[]): DialogueScript {
  const nodes: Record<string, DialogueNode> = {};
  lines.forEach((line, i) => {
    const [speaker, text] = typeof line === 'string' ? [npc as SpeakerId, line] : line;
    nodes[`n${i}`] = { speaker, text, next: i + 1 < lines.length ? `n${i + 1}` : undefined };
  });
  return { id: `friend_${npc}_h${heart}`, start: 'n0', nodes };
}

const SCENES: Record<StoryNpcId, Record<2 | 4 | 5, Line[]>> = {
  chi_nha: {
    2: [
      'Em ghé hoài, mấy bé Koi quen bóng em luôn rồi đó. Thấy bé Tancho không? Nó bơi ra trước tiên kìa.',
      'Hồi chị mới về đây, chị đâu biết gì về cá. Đêm đầu tiên chị rắc một lần hết nguyên hũ thức ăn, sáng ra cả hồ no lăn quay.',
      'Từ đó chị học được một điều: thương ai cũng phải vừa tay. Pha hương cũng vậy đó em.',
    ],
    4: [
      'Tối nay chị kể em nghe chuyện này, chị ít kể với ai lắm.',
      'Trước khi làm vườn, chị ngồi văn phòng suốt tám năm. Có hôm chị đứng trong thang máy, ngửi thoáng mùi trà trắng của ai đó, tự nhiên nước mắt chảy ra.',
      'Chị nhận ra lâu lắm rồi mình chưa hít thở cho đàng hoàng. Tuần sau chị xin nghỉ, rồi đi theo mùi trà đó tới tận cổng Miyako.',
      ['player', 'Vậy là một mùi hương đã đưa chị tới đây.'],
      'Ừ. Nên mỗi bình em pha, biết đâu cũng đang dẫn đường cho ai đó.',
    ],
    5: [
      '{name}, lại đây ngồi với chị. Chị để dành chỗ này cho em đó.',
      'Mấy bình em tặng, chị đặt dọc lối đá quanh hồ. Tối gió lên, mỗi bước đi là một mùi khác nhau, y như em đang dạo cùng chị.',
      'Khu vườn này có sáu bé Koi, một chú Shiba, một bé mèo, và giờ có thêm em. Đủ một nhà rồi.',
    ],
  },
  hoang: {
    2: [
      'Ê {name}! Biết gì không, hôm qua mình giao nhầm một đơn. Nhà số 12 với số 21, trời tối đọc ngược.',
      'Vậy mà cô khách mở ra ngửi xong nhất quyết không chịu đổi lại. Cô nói mùi này mới đúng là của cô.',
      'Thế là mình phải năn nỉ Studio làm thêm một bình cho nhà kia. Đi giao hàng riết rồi thấy, mùi hương nó tự chọn chủ á.',
    ],
    4: [
      'Bạn rảnh không? Leo lên thùng xe ngồi cho mát, mình kể nghe.',
      'Chiếc bán tải này của ba mình đó. Hồi xưa ba chở trái cây, trong xe lúc nào cũng thơm mùi cam.',
      'Lúc mình nhận xe, mùi cam bay hết rồi. Mình thử đủ loại sáp thơm mà không cái nào giống. Tới khi ngửi Cam Bergamot ở Miyako.',
      ['player', 'Nên Hoàng mới xin vào đây làm?'],
      'Ừ, xin liền trong ngày. Giờ sáng nào nổ máy cũng thấy như ba đang ngồi ghế bên. Đừng kể ai nha, quê lắm.',
    ],
    5: [
      'Nè, đưa tay đây. Chìa khóa dự phòng của em bán tải đó, móc khóa là que mây mình tự vót.',
      'Không phải để bạn lái đâu, mà để bạn biết trên xe lúc nào cũng có chỗ cho bạn.',
      'Bữa nào đi giao chung một chuyến. Mình lái, bạn đoán coi khách mở hộp ra sẽ cười kiểu gì!',
    ],
  },
  momo: {
    2: [
      'Gâu! {name} thơm thơm lại tới! (Mo Mo ngửi ống quần bạn một vòng rồi ngồi phịch lên chân bạn)',
      'Gâu gâu! Mo Mo có danh sách mùi thích nhất: một là gối vịt vàng, hai là xúc xích, ba là {name}.',
      'Hôm qua {name} hạng tư thôi đó. Ráng lên, xúc xích khó thắng lắm. Gâu!',
    ],
    4: [
      '(Mo Mo ngậm một thứ chạy tới, thả xuống trước mặt bạn: một chiếc nút gỗ cũ của lọ tinh dầu)',
      'Gâu… Cái này Mo Mo giấu dưới gốc cây lâu rồi. Hồi Mo Mo còn nhỏ xíu, có người cho Mo Mo ngửi nó rồi xoa đầu.',
      'Mùi bay gần hết, mà Mo Mo vẫn nhớ. Chó nhớ người bằng mũi mà!',
      ['player', '(Bạn đưa nút gỗ lên ngửi. Còn thoảng chút gỗ đàn hương)'],
      'Gâu! {name} giữ đi. Giờ {name} cũng là người Mo Mo nhớ bằng mũi rồi.',
    ],
    5: [
      'Gâu gâu gâu! (Mo Mo kéo chiếc gối vịt vàng tới, đẩy về phía bạn)',
      'Mo Mo cho {name} gối chung! Chưa ai được gối chung đâu nha, Sơn Tùng cũng chưa!',
      '(Mo Mo nằm cuộn tròn, gác cằm lên giày bạn rồi thở phì một cái thật dài)',
    ],
  },
  chi_nhi: {
    2: [
      'Em ngồi xuống đây, ghế này rộng hơn em tưởng đó. Bột ơi nhích qua xíu.',
      'Chị hay bị hỏi sao ngồi xích đu hoài. Thiệt ra lúc đung đưa chị nghĩ ra được nhiều thứ nhất.',
      'Cái tên của mấy bình hoa nhài trong Studio là chị nghĩ ra ở đây hết đó. Bí mật nghề nghiệp nha!',
    ],
    4: [
      'Có chuyện này chị muốn hỏi em. Em có bao giờ sợ mùi mình pha ra không ai thích không?',
      ['player', 'Có chứ. Lần nào bấm Hoàn Tất em cũng hồi hộp.'],
      'Chị cũng vậy. Bình đầu tiên chị pha bị chê là nồng quá, chị giấu nó dưới gầm ghế này cả năm trời.',
      'Rồi một đêm mưa, Bột đi lạc. Chị mở bình đó ra để ngoài hiên, nửa đêm nó lần theo mùi về, ướt nhẹp.',
      'Từ đó chị hiểu, không cần ai cũng thích. Chỉ cần đúng người cần nó tìm được đường về.',
    ],
    5: [
      '{name} nè, chị mới làm một việc hơi liều. Chị viết tên em lên thành ghế xích đu, chỗ khuất khuất ấy.',
      'Bên cạnh tên chị với dấu chân Bột. Nhìn kỹ mới thấy.',
      'Hôm nào em mệt cứ ra đây ngồi. Không cần nói gì hết, chị pha trà, Bột trực đùi.',
    ],
  },
  bot: {
    2: [
      'Meo~ {name}! Báo cáo: tuần này Bột chỉ ngủ gật có bốn lần thôi. Trưởng ca khen tiến bộ!',
      'Bí quyết là Bột ngồi cạnh cái máy dán hộp, nó kêu to quá không ngủ được. Thông minh hông?',
      'Mà lương đầu tiên Bột mua pate hết trơn rồi. Đừng nói chị Nhi nha, meo.',
    ],
    4: [
      'Meo… {name}, Bột hỏi nhỏ cái này nha. Đi làm có phải là lớn rồi không?',
      'Tại hồi nhỏ Bột ở trong một cái thùng giấy ngoài đường. Thùng đó có mùi gỗ với mùi mưa.',
      'Chị Nhi bưng nguyên cái thùng về nhà. Nên ngửi mùi gỗ là Bột biết: à, sắp được về nhà rồi.',
      ['player', 'Lớn rồi thì vẫn được cưng mà Bột.'],
      'Thiệt hả? Vậy Bột vừa làm nhân viên gương mẫu, vừa nằm đùi chị Nhi. Meo! Duyệt!',
    ],
    5: [
      'Meo meo! {name} nhìn nè! Bột được phát thẻ nhân viên chính thức, có hình chụp đàng hoàng!',
      'Mục "người liên hệ khi cần" Bột ghi hai tên: chị Nhi với {name}. Trưởng ca hỏi {name} là ai, Bột nói là người nhà.',
      'Tháng sau lãnh lương Bột bao trà sữa. Bột trả thiệt đó, có hóa đơn luôn!',
    ],
  },
  guide: {
    2: [
      'Bạn để ý không, dạo này mình không còn phải nhắc bạn bấm phím nào nữa rồi.',
      'Mình đón nhiều người vào Studio lắm. Ai cũng hỏi bình nào thơm nhất. Riêng bạn lại hỏi vì sao nó thơm.',
      'Câu hỏi đó mình thích hơn nhiều.',
    ],
    4: [
      'Cho mình thú nhận chút nha: mình thuộc lòng cả 48 nốt hương, nhưng chưa từng tự pha một bình cho riêng mình.',
      ['player', 'Sao vậy? Bạn rành nhất Studio mà.'],
      'Chắc tại mình quen đứng bên cạnh người khác. Hướng dẫn thì dễ, còn chọn cho mình lại thấy khó.',
      'Tối qua mình thử rồi. Ba giọt tuyết tùng, hai giọt trà trắng… Run tay làm đổ một giọt, mà thấy vui ghê.',
      'Cảm ơn bạn. Nhìn bạn pha hoài nên mình mới dám đó.',
    ],
    5: [
      '{name}, bình đầu tiên của mình xong rồi. Mình đặt tên nó là "Người Đứng Cạnh".',
      'Mùi của nó hơi vụng, tầng giữa còn lỏng. Vậy mà mình không muốn sửa giọt nào hết.',
      'Từ giờ bạn không còn là khách của mình nữa, mà là đồng nghiệp. Bàn Pha Chế luôn có chỗ cho hai người!',
    ],
  },
};

export function getHeartStory(npc: StoryNpcId, heart: number): DialogueScript | null {
  const lines = SCENES[npc]?.[heart as 2 | 4 | 5];
  return lines ? script(npc, heart, lines) : null;
}

const GIFT_LINES: Record<StoryNpcId, Record<GiftReaction, string>> = {
  chi_nha: {
    love: 'Trời ơi, "{gift}"… Dịu mà trong veo, đúng gu chị luôn! Chị đặt ngay cạnh hồ cho mấy bé Koi hưởng ké nha.',
    like: '"{gift}" thơm dễ chịu ghê. Cảm ơn em, tối nay chị cắm liền.',
    ok: 'Em tự tay pha tặng chị hả? Chị quý lắm. Lần sau thử thêm chút trà trắng hay hoa sen xem sao nha.',
  },
  hoang: {
    love: 'Ê đỉnh vậy! "{gift}" mà để trên cabin thì chạy nguyên ngày không mệt. Của mình rồi nha, không trả đâu!',
    like: '"{gift}" hả, thơm đó! Để mình treo lên xe chạy thử một vòng.',
    ok: 'Cảm ơn nha! Hơi khác gu mình xíu, mình khoái cam bergamot với gỗ hơn. Mà quà bạn tặng thì vẫn lên xe!',
  },
  momo: {
    love: 'Gâu gâu gâu! (Mo Mo ngửi "{gift}" rồi lăn ra đất, đuôi quạt như chong chóng)',
    like: 'Gâu! (Mo Mo ngửi "{gift}", hắt xì một cái rồi vẫy đuôi)',
    ok: 'Gâu? (Mo Mo nghiêng đầu ngửi "{gift}". Hình như Mo Mo thích mùi ngọt hơn, nhưng vẫn liếm tay bạn)',
  },
  chi_nhi: {
    love: '"{gift}"… chị nhắm mắt lại là thấy nguyên vườn hoa luôn. Em pha riêng cho chị thiệt hả?',
    like: 'Ưm, "{gift}" dễ thương quá. Để chị đặt cạnh ghế xích đu, Bột chắc cũng thích.',
    ok: 'Cảm ơn em nha! Chị hợp mùi hoa hơn một chút, mà bình này chị sẽ để dành cho những ngày mưa.',
  },
  bot: {
    love: 'Meo meo meo! "{gift}" ấm như nằm trong chăn mới giặt! Bột ôm đi làm luôn được hông?',
    like: 'Meo~ "{gift}" thơm đó! Bột cho 4 trên 5 cái pate.',
    ok: 'Meo, cảm ơn nha! Bột thích mùi ấm ấm, gỗ gỗ hơn xíu. Mà cái hộp đựng thì Bột nằm vừa khít!',
  },
  guide: {
    love: '"{gift}" cân bằng quá! Nền ấm giữ được cả ba tầng. Mình xin phép ghi vào sổ mẫu của Studio nha.',
    like: '"{gift}" có cá tính đó. Cảm ơn bạn, mình đặt ở quầy đón khách.',
    ok: 'Cảm ơn bạn! Mình ngửi ra ý tưởng rồi. Thêm một nốt gỗ làm nền là bình này sẽ đứng vững hơn nhiều.',
  },
};

export function getGiftScript(npc: StoryNpcId, reaction: GiftReaction, giftName: string): DialogueScript {
  return {
    id: `gift_${npc}_${reaction}`,
    start: 'n0',
    nodes: { n0: { speaker: npc, text: GIFT_LINES[npc][reaction].replace('{gift}', () => giftName) } },
  };
}
