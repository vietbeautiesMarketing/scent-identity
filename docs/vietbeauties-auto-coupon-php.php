<?php
/**
 * MIYAKO HOME SCENT STUDIO -> VIETBEAUTIES.VN AUTO-COUPON (PHP - OPTION B)
 *
 * HƯỚNG DẪN CÀI ĐẶT (chọn 1 trong 2 cách):
 * - Cách 1 (File functions.php): Mở wp-content/themes/flatsome-child/functions.php,
 *   cuộn xuống cuối file và dán TOÀN BỘ code từ dòng "if ( ! defined( 'ABSPATH' ) )"
 *   trở xuống (KHÔNG copy dòng "<?php" ở đầu file này).
 * - Cách 2 (Plugin Code Snippets): Tạo snippet mới -> dán code từ dòng
 *   "if ( ! defined( 'ABSPATH' ) )" trở xuống -> chọn "Run everywhere" -> Save & Activate.
 *
 * Hỗ trợ đầy đủ cả WooCommerce Classic (Flatsome) lẫn WooCommerce Cart/Checkout Blocks,
 * đồng thời tương thích với plugin cache trang (LiteSpeed / WP Rocket / Cloudflare).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( 'miyako_studio_allowed_coupons' ) ) {
	function miyako_studio_allowed_coupons() {
		return array( 'miyako50', 'miyako50k', 'miyako20k' );
	}
}

if ( ! function_exists( 'miyako_studio_format_coupon' ) ) {
	function miyako_studio_format_coupon( $raw ) {
		$code = strtolower( trim( sanitize_text_field( (string) $raw ) ) );
		if ( function_exists( 'wc_format_coupon_code' ) ) {
			$code = strtolower( wc_format_coupon_code( $code ) );
		}
		return $code;
	}
}

if ( ! function_exists( 'miyako_studio_set_cookie' ) ) {
	function miyako_studio_set_cookie( $name, $value, $expire ) {
		if ( headers_sent() ) {
			return;
		}
		$path   = defined( 'COOKIEPATH' ) && COOKIEPATH ? COOKIEPATH : '/';
		$domain = defined( 'COOKIE_DOMAIN' ) ? COOKIE_DOMAIN : '';
		setcookie( $name, $value, $expire, $path, $domain, is_ssl(), false );
	}
}

/**
 * 1. Bắt ?coupon=miyako20 hoặc ?coupon=miyako50 từ link game sang vietbeauties.vn
 */
if ( ! function_exists( 'miyako_studio_capture_coupon_param' ) ) {
	function miyako_studio_capture_coupon_param() {
		if ( empty( $_GET['coupon'] ) ) {
			return;
		}

		$code = miyako_studio_format_coupon( wp_unslash( $_GET['coupon'] ) );
		if ( ! in_array( $code, miyako_studio_allowed_coupons(), true ) ) {
			return;
		}

		$expires = time() + ( 7 * DAY_IN_SECONDS );
		miyako_studio_set_cookie( 'miyako_auto_coupon', $code, $expires );
		miyako_studio_set_cookie( 'miyako_auto_coupon_removed', '', time() - HOUR_IN_SECONDS );
		$_COOKIE['miyako_auto_coupon'] = $code;
		unset( $_COOKIE['miyako_auto_coupon_removed'] );

		if ( function_exists( 'WC' ) && WC() && WC()->session ) {
			WC()->session->set( 'miyako_auto_coupon', $code );
			WC()->session->set( 'miyako_auto_coupon_removed', '' );
		}
	}
	add_action( 'init', 'miyako_studio_capture_coupon_param', 5 );
}

/**
 * 1b. Backup phía trình duyệt để lưu cookie ngay cả khi trang sản phẩm đang dùng Page Cache
 */
if ( ! function_exists( 'miyako_studio_capture_coupon_cookie_js' ) ) {
	function miyako_studio_capture_coupon_cookie_js() {
		?>
		<script>
		(function () {
			try {
				var params = new URLSearchParams(window.location.search);
				var c = (params.get("coupon") || "").trim().toLowerCase();
				if (c === "miyako50" || c === "miyako50k" || c === "miyako20k") {
					document.cookie = "miyako_auto_coupon=" + encodeURIComponent(c) + "; max-age=604800; path=/; SameSite=Lax";
					document.cookie = "miyako_auto_coupon_removed=; max-age=0; path=/; SameSite=Lax";
				}
			} catch (e) {}
		})();
		</script>
		<?php
	}
	add_action( 'wp_footer', 'miyako_studio_capture_coupon_cookie_js', 99 );
}

/**
 * 2. Tự động áp dụng mã giảm giá vào giỏ hàng WooCommerce (Classic + Cart/Checkout Blocks)
 */
if ( ! function_exists( 'miyako_studio_apply_saved_coupon' ) ) {
	function miyako_studio_apply_saved_coupon() {
		static $processed = false;
		if ( $processed ) {
			return;
		}

		if ( is_admin() && ! wp_doing_ajax() ) {
			return;
		}
		if ( ! function_exists( 'WC' ) || ! WC() || ! WC()->cart || WC()->cart->is_empty() ) {
			return;
		}

		$code = '';
		if ( WC()->session ) {
			$code = miyako_studio_format_coupon( WC()->session->get( 'miyako_auto_coupon', '' ) );
		}
		if ( ! $code && ! empty( $_COOKIE['miyako_auto_coupon'] ) ) {
			$code = miyako_studio_format_coupon( wp_unslash( $_COOKIE['miyako_auto_coupon'] ) );
		}

		if ( ! in_array( $code, miyako_studio_allowed_coupons(), true ) ) {
			return;
		}

		// Tôn trọng nếu khách tự bấm gỡ mã giảm giá khỏi giỏ hàng
		$removed_session = WC()->session ? miyako_studio_format_coupon( WC()->session->get( 'miyako_auto_coupon_removed', '' ) ) : '';
		$removed_cookie  = ! empty( $_COOKIE['miyako_auto_coupon_removed'] )
			? miyako_studio_format_coupon( wp_unslash( $_COOKIE['miyako_auto_coupon_removed'] ) )
			: '';
		if ( $removed_session === $code || $removed_cookie === $code ) {
			return;
		}

		if ( WC()->cart->has_discount( $code ) ) {
			$processed = true;
			return;
		}

		if ( class_exists( 'WC_Coupon' ) ) {
			$coupon = new WC_Coupon( $code );
			if ( ! $coupon->get_id() ) {
				return;
			}
		}

		$processed = true;
		WC()->cart->apply_coupon( $code );
	}
	add_action( 'woocommerce_add_to_cart', 'miyako_studio_apply_saved_coupon', 20 );
	add_action( 'woocommerce_cart_loaded_from_session', 'miyako_studio_apply_saved_coupon', 20 );
	add_action( 'woocommerce_before_cart', 'miyako_studio_apply_saved_coupon', 20 );
	add_action( 'woocommerce_before_checkout_form', 'miyako_studio_apply_saved_coupon', 20 );
}

/**
 * 3. Ghi nhận nếu khách tự xóa mã giảm giá khỏi giỏ hàng để không tự động add lại
 */
if ( ! function_exists( 'miyako_studio_track_removed_coupon' ) ) {
	function miyako_studio_track_removed_coupon( $coupon_code ) {
		$code = miyako_studio_format_coupon( $coupon_code );
		if ( ! in_array( $code, miyako_studio_allowed_coupons(), true ) ) {
			return;
		}
		if ( function_exists( 'WC' ) && WC() && WC()->session ) {
			WC()->session->set( 'miyako_auto_coupon_removed', $code );
		}
		miyako_studio_set_cookie( 'miyako_auto_coupon_removed', $code, time() + DAY_IN_SECONDS );
	}
	add_action( 'woocommerce_removed_coupon', 'miyako_studio_track_removed_coupon', 10, 1 );
}

/**
 * 4. Xóa mã tạm sau khi khách đặt hàng thành công
 */
if ( ! function_exists( 'miyako_studio_clear_coupon_after_order' ) ) {
	function miyako_studio_clear_coupon_after_order() {
		miyako_studio_set_cookie( 'miyako_auto_coupon', '', time() - HOUR_IN_SECONDS );
		miyako_studio_set_cookie( 'miyako_auto_coupon_removed', '', time() - HOUR_IN_SECONDS );
		if ( function_exists( 'WC' ) && WC() && WC()->session ) {
			WC()->session->set( 'miyako_auto_coupon', '' );
			WC()->session->set( 'miyako_auto_coupon_removed', '' );
		}
	}
	add_action( 'woocommerce_thankyou', 'miyako_studio_clear_coupon_after_order', 20 );
}
