import type { Localized } from '@muvuki/shared';

type Scale = readonly [string, string];

/** As duas pontas de cada escala do Sintonia. Entradas novas vão no fim. */
export const TUNE_SCALES: readonly Localized<Scale>[] = [
  { pt: ['Frio', 'Quente'], en: ['Cold', 'Hot'], es: ['Frío', 'Caliente'] },
  { pt: ['Barato', 'Caro'], en: ['Cheap', 'Expensive'], es: ['Barato', 'Caro'] },
  { pt: ['Feio', 'Bonito'], en: ['Ugly', 'Beautiful'], es: ['Feo', 'Bonito'] },
  { pt: ['Inútil', 'Útil'], en: ['Useless', 'Useful'], es: ['Inútil', 'Útil'] },
  { pt: ['Chato', 'Divertido'], en: ['Boring', 'Fun'], es: ['Aburrido', 'Divertido'] },
  { pt: ['Leve', 'Pesado'], en: ['Light', 'Heavy'], es: ['Liviano', 'Pesado'] },
  { pt: ['Lento', 'Rápido'], en: ['Slow', 'Fast'], es: ['Lento', 'Rápido'] },
  { pt: ['Pequeno', 'Gigante'], en: ['Tiny', 'Huge'], es: ['Pequeño', 'Gigante'] },
  { pt: ['Mole', 'Duro'], en: ['Soft', 'Hard'], es: ['Blando', 'Duro'] },
  { pt: ['Silencioso', 'Barulhento'], en: ['Quiet', 'Loud'], es: ['Silencioso', 'Ruidoso'] },
  {
    pt: ['Dá sono', 'Dá energia'],
    en: ['Makes you sleepy', 'Gives you energy'],
    es: ['Da sueño', 'Da energía'],
  },
  {
    pt: ['Coisa de criança', 'Coisa de adulto'],
    en: ['For kids', 'For grown-ups'],
    es: ['Cosa de niños', 'Cosa de adultos'],
  },
  {
    pt: ['Fácil de fazer', 'Difícil de fazer'],
    en: ['Easy to do', 'Hard to do'],
    es: ['Fácil de hacer', 'Difícil de hacer'],
  },
  {
    pt: ['Pouco saudável', 'Muito saudável'],
    en: ['Unhealthy', 'Healthy'],
    es: ['Poco saludable', 'Muy saludable'],
  },
  { pt: ['Raro', 'Comum'], en: ['Rare', 'Common'], es: ['Raro', 'Común'] },
  { pt: ['Antigo', 'Moderno'], en: ['Old', 'Modern'], es: ['Antiguo', 'Moderno'] },
  { pt: ['Seguro', 'Perigoso'], en: ['Safe', 'Dangerous'], es: ['Seguro', 'Peligroso'] },
  {
    pt: ['Não assusta', 'Assusta muito'],
    en: ['Not scary', 'Terrifying'],
    es: ['No asusta', 'Asusta mucho'],
  },
  {
    pt: ['Cheira mal', 'Cheira bem'],
    en: ['Smells bad', 'Smells good'],
    es: ['Huele mal', 'Huele bien'],
  },
  {
    pt: ['Comida ruim', 'Comida deliciosa'],
    en: ['Bad food', 'Delicious food'],
    es: ['Comida mala', 'Comida deliciosa'],
  },
  {
    pt: ['Filme ruim', 'Filme ótimo'],
    en: ['Bad movie', 'Great movie'],
    es: ['Película mala', 'Gran película'],
  },
  {
    pt: ['Presente ruim', 'Presente perfeito'],
    en: ['Bad gift', 'Perfect gift'],
    es: ['Mal regalo', 'Regalo perfecto'],
  },
  {
    pt: ['Animal fofo', 'Animal assustador'],
    en: ['Cute animal', 'Scary animal'],
    es: ['Animal tierno', 'Animal aterrador'],
  },
  {
    pt: ['Pouco famoso', 'Muito famoso'],
    en: ['Barely known', 'Very famous'],
    es: ['Poco famoso', 'Muy famoso'],
  },
  {
    pt: ['Mau hábito', 'Bom hábito'],
    en: ['Bad habit', 'Good habit'],
    es: ['Mal hábito', 'Buen hábito'],
  },
  {
    pt: ['Dia a dia', 'Ocasião especial'],
    en: ['Everyday', 'Special occasion'],
    es: ['Día a día', 'Ocasión especial'],
  },
  {
    pt: ['Dura pouco', 'Dura para sempre'],
    en: ['Short-lived', 'Lasts forever'],
    es: ['Dura poco', 'Dura para siempre'],
  },
  { pt: ['Seco', 'Molhado'], en: ['Dry', 'Wet'], es: ['Seco', 'Mojado'] },
  { pt: ['Liso', 'Áspero'], en: ['Smooth', 'Rough'], es: ['Liso', 'Áspero'] },
  {
    pt: ['Fácil de perdoar', 'Imperdoável'],
    en: ['Forgivable', 'Unforgivable'],
    es: ['Perdonable', 'Imperdonable'],
  },
  {
    pt: ['Ruim para um encontro', 'Bom para um encontro'],
    en: ['Bad for a date', 'Good for a date'],
    es: ['Malo para una cita', 'Bueno para una cita'],
  },
  {
    pt: ['Vergonha nenhuma', 'Muita vergonha'],
    en: ['Not embarrassing', 'Very embarrassing'],
    es: ['Nada vergonzoso', 'Muy vergonzoso'],
  },
  {
    pt: ['Trabalho fácil', 'Trabalho difícil'],
    en: ['Easy job', 'Tough job'],
    es: ['Trabajo fácil', 'Trabajo difícil'],
  },
  {
    pt: ['Música para dormir', 'Música para dançar'],
    en: ['Music to sleep to', 'Music to dance to'],
    es: ['Música para dormir', 'Música para bailar'],
  },
  {
    pt: ['Coisa de verão', 'Coisa de inverno'],
    en: ['Summer thing', 'Winter thing'],
    es: ['Cosa de verano', 'Cosa de invierno'],
  },
  {
    pt: ['Se faz sozinho', 'Se faz em grupo'],
    en: ['Done alone', 'Done in a group'],
    es: ['Se hace solo', 'Se hace en grupo'],
  },
  {
    pt: ['Superpoder inútil', 'Superpoder incrível'],
    en: ['Useless superpower', 'Amazing superpower'],
    es: ['Superpoder inútil', 'Superpoder increíble'],
  },
  {
    pt: ['Fácil de quebrar', 'Impossível de quebrar'],
    en: ['Fragile', 'Unbreakable'],
    es: ['Fácil de romper', 'Imposible de romper'],
  },
  {
    pt: ['Conversa leve', 'Conversa séria'],
    en: ['Small talk', 'Serious talk'],
    es: ['Charla ligera', 'Charla seria'],
  },
  { pt: ['Doce', 'Salgado'], en: ['Sweet', 'Salty'], es: ['Dulce', 'Salado'] },
];
