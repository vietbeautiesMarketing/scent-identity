# Perf baseline (trước khi tối ưu) — 2026-12-18

Đo bằng `window.__miyakoPerf.sample(5)` (dev only, `src/components/scene/RendererStatsProbe.tsx`),
trong browser pane của Claude desktop trên máy dev (Mac, màn 120 Hz). FPS bị giới hạn bởi vsync nên
draw call / triangle / số shader program là chỉ số chính để so sánh.

| Khu | Tier | FPS | avg ms | worst ms | Draw calls | Triangles | Programs |
|---|---|---|---|---|---|---|---|
| Courtyard | high | 123 | 8.1 | 9.7 | 546–589 | 620k–710k | 27–33 |
| Studio | high | 108–123 | 8.2–9.2 | 13.5–17.1 | 791 | 668k | 34 |
| Studio | medium | 120 | 8.4 | 13.7 | 792 | 669k | — |
| Studio | ultra | 99 | 10.1 | 14.0 | 799 | 668k | — |

Ghi chú:
- Sau 3 lần đổi tier, số shader program tăng 34 → 64: mỗi lần đổi tier đều compile lại shader.
- Khi mở thoại Hướng dẫn viên, số canvas WebGL là 2.

## Sau tối ưu B1/B2 — cùng máy, cùng cách đo

| Khu | Tier | FPS | avg ms | worst ms | Draw calls | Shadow pass / frame |
|---|---|---|---|---|---|---|
| Courtyard | high | 125 | 8.0 | 9.2 | 445 (trước: 612, cùng góc camera) | vẫn vẽ lại mỗi frame (thú cưng, xe tải đang di chuyển) |
| Studio | high | 129 | 7.7 | 13.5 | 667–694 (trước: 791) | 0 khi không có gì di chuyển (trước: ~535 draw call, 166k tam giác) |
| Studio | medium | 130 | 7.7 | 8.9 | 673 (trước: 792) | 0 |
| Studio | ultra | 130 | 7.7 | 9.7 | 677 (trước: 799) | 0 — FPS ultra 99 → 130 |

So từng pixel giữa bản có và không có batching (render cùng một frame): Studio lệch 34/1.17M pixel,
Courtyard lệch 11/1.17M, đều do thứ tự vẽ trên các bề mặt trùng mặt phẳng. Ngoài ra hình ảnh không đổi.

Những gì đã làm:
- `ShadowMapScheduler`: shadow map chỉ vẽ lại khi có vật đổ bóng thay đổi.
- `StaticInstancer`: tự gộp decor tĩnh giống nhau thành InstancedMesh.
- Bot và người chơi online tách sang `ParticipantsLayer` (đã memo), để tick presence không render lại cả phòng.
- Chai trên kệ được memo và mỗi chai tự đọc trạng thái hover của mình. Bàn pha chế và bàn trưng bày cũng được memo.
- GLB môi trường chỉ xử lý một lần mỗi phiên.
- Joystick mobile cập nhật thẳng vào DOM, không qua React state.
- Bật frustum culling (với bounding sphere có padding) cho mascot và NPC.
- Khay tinh dầu bot cầm không còn đổ bóng (đồng bộ với thân nhân vật, vốn không đổ bóng).

Chưa làm (lợi ích thấp hoặc có rủi ro đổi hình): bake đèn courtyard, nén GLB môi trường, hitbox cho raycast (đo được ~0,2 ms mỗi lần di chuột).

## Sau khi thêm cốt truyện

- Hộp thoại NPC (Hướng dẫn viên, Chị Nhã, Hoàng, Mo Mo, Chị Nhi, Bột) không còn mở canvas WebGL thứ hai: chỉ 1 canvas
  (trước: 2). Camera chính tiến lại gần NPC thay cho chân dung 3D.
- Lớp truyện trong scene chỉ tốn tối đa 4 draw call: 1 sprite dấu "!/?/…" trên đầu NPC, 1 vòng sáng ở điểm tương tác,
  và gói hàng ở Level 2 (3 mesh, không đổ bóng để không làm shadow map vẽ lại).
- Courtyard, tier high, khung 1280×800 ở điểm xuất phát: 125 FPS, 8.0 ms, 626 draw call (khung rộng hơn nên thấy
  nhiều hơn so với số đo 445 ở pane hẹp phía trên). StaticInstancer vẫn gộp 305 mesh thành 39 batch.
