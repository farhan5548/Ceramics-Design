import { dataService } from './dataService.js';

function formatPkr(price) {
  if (price === null || price === undefined || price === '') return '';
  const num = Number(price);
  if (Number.isNaN(num) || num <= 0) return '';
  return `Rs. ${num.toLocaleString('en-PK')}`;
}

/**
 * Generates contextual responses for the Sunrise Ceramics AI assistant
 * using live catalog and company metadata.
 */
export function generateChatbotReply(message = '') {
  const query = message.toLowerCase().trim();
  const products = dataService.getProducts();
  const settings = dataService.getSettings();

  if (!query) {
    return {
      reply: `Welcome to ${settings.companyName}! Ask me about our ceramic collections, PKR pricing, custom hospitality orders, or booking a Lahore studio consultation.`,
      suggestedRoutes: ['/products', '/book-meeting'],
    };
  }

  if (query.includes('price') || query.includes('cost') || query.includes('how much') || query.includes('pkr') || query.includes('rs')) {
    const pricedProducts = products.filter((p) => formatPkr(p.price));
    if (pricedProducts.length === 0) {
      return {
        reply: 'Our ceramic pieces are priced individually and by custom commission. Explore the catalog or book a studio consultation for pricing details.',
        suggestedRoutes: ['/products', '/book-meeting'],
      };
    }
    const priceList = pricedProducts
      .slice(0, 4)
      .map((p) => `${p.name} (${formatPkr(p.price)})`)
      .join(', ');
    return {
      reply: `Our studio pieces range across tableware, vases, teaware, and planters. Popular selections include ${priceList}. Would you like details on a specific piece?`,
      suggestedRoutes: ['/products'],
    };
  }

  if (query.includes('meeting') || query.includes('book') || query.includes('appointment') || query.includes('consult')) {
    return {
      reply: `You can schedule a private showroom or virtual consultation with our ceramicists anytime on our Book a Meeting page. Our Lahore studio is open ${settings.hours}.`,
      suggestedRoutes: ['/book-meeting'],
    };
  }

  if (query.includes('ceo') || query.includes('story') || query.includes('about') || query.includes('ayesha') || query.includes('founder')) {
    return {
      reply: `${settings.companyName} was founded by ${settings.ceoName} (${settings.ceoTitle}). You can watch her studio introduction video and explore our kiln heritage on the Company Story page.`,
      suggestedRoutes: ['/about'],
    };
  }

  if (query.includes('contact') || query.includes('whatsapp') || query.includes('phone') || query.includes('email') || query.includes('address')) {
    return {
      reply: `Reach us at ${settings.email} or ${settings.phone}, visit our showroom at ${settings.address}, or tap the WhatsApp button at the bottom-right for instant messaging.`,
      suggestedRoutes: ['/book-meeting'],
    };
  }

  if (query.includes('care') || query.includes('dishwasher') || query.includes('microwave') || query.includes('material') || query.includes('glaze')) {
    return {
      reply: `Most ${settings.companyName} tableware is high-fired at 1220°C using lead-free mineral glazes and is dishwasher & microwave safe. Architectural planters and raw bisque vessels are best wiped clean with a damp cloth.`,
      suggestedRoutes: ['/products'],
    };
  }

  const matchedProduct = products.find((p) => {
    const pName = (p.name || '').toLowerCase();
    const pCat = (p.category || '').toLowerCase();
    return (
      (pName && query.includes(pName)) ||
      pCat.split(/\s+/).some((word) => word.length > 3 && query.includes(word)) ||
      pName.split(/\s+/).some((word) => word.length > 3 && query.includes(word))
    );
  });

  if (matchedProduct) {
    const formattedPrice = formatPkr(matchedProduct.price);
    const priceSegment = formattedPrice ? ` (${formattedPrice})` : '';
    const material = matchedProduct.material || 'High-Fire Stoneware';
    const glaze = matchedProduct.glaze || 'Mineral Satin';
    const dimensions = matchedProduct.dimensions ? ` (${matchedProduct.dimensions})` : '';
    return {
      reply: `${matchedProduct.name}${priceSegment} is crafted from ${material} with a ${glaze} finish${dimensions}. ${matchedProduct.description || ''}`,
      suggestedRoutes: [`/products/${matchedProduct.id}`, '/book-meeting'],
    };
  }

  return {
    reply: `I can help you explore our ${products.length} handcrafted ceramic collections, learn about custom architectural orders across Pakistan, watch our CEO's studio story, or book a consultation with ${settings.companyName}. What would you like to discover?`,
    suggestedRoutes: ['/products', '/about', '/book-meeting'],
  };
}
