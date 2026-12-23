/* R2Y Global — extra copy for the cinematic homepage (v2), merged into the main dictionary. */
(function () {
  const add = {
    en: {
      'v2.scroll': 'Scroll to follow your order',
      'v2.svc.word': 'Our services',
      'v2.svc.title': 'Everything your China order needs, under one roof.',
      'v2.svc.lead': 'One team in Shenzhen handles the factory, the inspection, the paperwork and the delivery.',
      'v2.j.label': 'Follow one container',
      'v2.j1.t': 'Every order travels with us.', 'v2.j1.d': 'From the factory gate to your warehouse, one R2Y contact follows each carton.',
      'v2.j2.t': 'Open the doors.', 'v2.j2.d': 'Before anything is sealed, we look inside.',
      'v2.j3.t': 'Total cargo visibility.', 'v2.j3.d': 'Carton counts, labels, weights and photos, checked on site and sent to you before departure.',
      'v2.j4.t': 'Packed to arrive.', 'v2.j4.d': 'Export cartons, pallets and labels in your language, loaded by our team.',
      'v2.j5.t': 'Consolidated in Shenzhen.', 'v2.j5.d': 'Goods from several suppliers combined into one shipment to cut your freight cost.',
      'v2.j6.t': 'Shipped your way.', 'v2.j6.d': 'Sea, air, rail or express, with customs paperwork handled at both ends.',
      'v2.split.t': 'Reliability at every milestone.',
      'v2.split.d': 'You get a photo report at each step: production, inspection, loading and departure.',
    },
    fr: {
      'v2.scroll': 'Faites défiler pour suivre votre commande',
      'v2.svc.word': 'Nos services',
      'v2.svc.title': 'Tout ce dont votre commande en Chine a besoin, au même endroit.',
      'v2.svc.lead': 'Une seule équipe à Shenzhen gère l’usine, l’inspection, les documents et la livraison.',
      'v2.j.label': 'Suivez un conteneur',
      'v2.j1.t': 'Chaque commande voyage avec nous.', 'v2.j1.d': 'De la sortie d’usine à votre entrepôt, un interlocuteur R2Y suit chaque carton.',
      'v2.j2.t': 'Ouvrez les portes.', 'v2.j2.d': 'Avant de sceller quoi que ce soit, nous regardons à l’intérieur.',
      'v2.j3.t': 'Visibilité totale sur la cargaison.', 'v2.j3.d': 'Nombre de cartons, étiquettes, poids et photos, vérifiés sur place et envoyés avant le départ.',
      'v2.j4.t': 'Emballé pour arriver.', 'v2.j4.d': 'Cartons export, palettes et étiquettes dans votre langue, chargés par notre équipe.',
      'v2.j5.t': 'Groupé à Shenzhen.', 'v2.j5.d': 'Les marchandises de plusieurs fournisseurs réunies en une expédition pour réduire le fret.',
      'v2.j6.t': 'Expédié comme vous voulez.', 'v2.j6.d': 'Mer, air, rail ou express, avec les formalités douanières gérées des deux côtés.',
      'v2.split.t': 'La fiabilité à chaque étape.',
      'v2.split.d': 'Vous recevez un rapport photo à chaque étape : production, inspection, chargement et départ.',
    },
    ar: {
      'v2.scroll': 'مرّر لتتابع طلبيتك',
      'v2.svc.word': 'خدماتنا',
      'v2.svc.title': 'كل ما تحتاجه طلبيتك من الصين، تحت سقف واحد.',
      'v2.svc.lead': 'فريق واحد في شنتشن يتولى المصنع والفحص والمستندات والتسليم.',
      'v2.j.label': 'تابع حاوية واحدة',
      'v2.j1.t': 'كل طلبية تسافر معنا.', 'v2.j1.d': 'من بوابة المصنع إلى مستودعك، مسؤول واحد من R2Y يتابع كل كرتونة.',
      'v2.j2.t': 'افتح الأبواب.', 'v2.j2.d': 'قبل إغلاق أي شيء، ننظر إلى الداخل.',
      'v2.j3.t': 'رؤية كاملة للبضاعة.', 'v2.j3.d': 'عدد الكراتين والملصقات والأوزان والصور، نفحصها في الموقع ونرسلها لك قبل الشحن.',
      'v2.j4.t': 'مغلّفة لتصل سليمة.', 'v2.j4.d': 'كراتين تصدير ومنصات وملصقات بلغتك، يحمّلها فريقنا.',
      'v2.j5.t': 'تجميع في شنتشن.', 'v2.j5.d': 'بضائع عدة موردين في شحنة واحدة لتخفيض تكلفة الشحن.',
      'v2.j6.t': 'نشحن بالطريقة التي تناسبك.', 'v2.j6.d': 'بحرًا أو جوًا أو بالقطار أو بالبريد السريع، مع إنجاز الجمارك في الطرفين.',
      'v2.split.t': 'موثوقية في كل مرحلة.',
      'v2.split.d': 'تصلك صور وتقرير في كل خطوة: الإنتاج والفحص والتحميل والمغادرة.',
    },
  };
  const D = (window.R2Y_I18N = window.R2Y_I18N || {});
  Object.keys(add).forEach((l) => { D[l] = Object.assign(D[l] || {}, add[l]); });
})();
