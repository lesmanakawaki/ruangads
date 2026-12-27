function isVisible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    parseFloat(style.opacity) === 0
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/**
 * Port dari script pencarian checkout Scalev asli.
 * Jika halaman dipasang bersama embed Scalev, tombol akan otomatis scroll ke formulir Scalev.
 * Jika berjalan mandiri, akan scroll mulus ke bagian #scalev-checkout ("Lengkapi Data").
 */
export function findCheckoutTarget(): HTMLElement | null {
  const headings = Array.from(
    document.querySelectorAll("h1,h2,h3,h4,h5,h6,label,[role='heading'],legend"),
  );

  const textTarget = headings.find(
    (el) =>
      isVisible(el) &&
      /(pengambilan\s+produk|lengkapi\s+data)/i.test((el.textContent || '').trim()),
  );

  if (textTarget) {
    return (
      textTarget.closest('form') ||
      textTarget.closest('section') ||
      textTarget.parentElement?.parentElement ||
      (textTarget as HTMLElement)
    );
  }

  const selectors = [
    '#scalev-checkout',
    '#checkout',
    "[id*='checkout' i]",
    "[class*='checkout' i]",
    'form',
    "iframe[src*='checkout' i]",
    "iframe[src*='scalev' i]",
  ];

  for (const selector of selectors) {
    const match = Array.from(document.querySelectorAll(selector)).find(
      (node) =>
        isVisible(node) &&
        node.id !== 'scalev-scroll-fix' &&
        node.id !== 'lengkapi-data-diri',
    );
    if (match) return match as HTMLElement;
  }

  return null;
}

export function scrollToCheckout(maxAttempts = 12): void {
  let attempts = 0;

  const tryScroll = () => {
    const target = findCheckoutTarget();
    if (target) {
      target.style.scrollMarginTop = '88px';
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    attempts += 1;
    if (attempts < maxAttempts) {
      window.setTimeout(tryScroll, 250);
    }
  };

  tryScroll();
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string | null {
  const cleaned = phoneNumber.replace(/\D/g, '');
  if (!cleaned) return null;
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}
