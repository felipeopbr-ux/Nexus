// Usado na classificação de novos itens do extrato. O histórico não é reclassificado.
function isOnlinePurchase(desc) {
  const ONLINE =
    /shopee|shopp?e\b|tik ?tok ?shop|tiktok|mercado ?livre|mercadolivre|aliexpress|ali ?express|alibaba|shein|temu|amazon(?! ?prime)|magalu|magazine ?luiza|americanas|submarino|casas ?bahia|kabum|netshoes|zattini|dafiti|enjoei|olx|shopify|\bwish\b|\bmeli\b|\bnuvem ?shop|bytedance|shpp brasil|marketplace vendas|epague|ips brazil|bass pago|confipag|paguefy|cn pay|jim\.com/i;
  return ONLINE.test(desc) && !/prime ?video|amazon ?prime|kindle ?unl/i.test(desc);
}
