const DEFAULT_SKIN = ['#f6d5bd', '#e9b995', '#d79c72', '#bd805a', '#89563d'];
const DEFAULT_HAIR = ['#35251f', '#4b3025', '#8b5630', '#181716', '#aa7749', '#d8b277'];
const DEFAULT_SHIRT = ['#e87b5b', '#4e9c8b', '#5887b7', '#e9b94f', '#a17ac4', '#ef9a9a', '#8aa693', '#e89b58'];
const ACCESSORY = ['none', 'glasses', 'hat', 'mask', 'clip'];
export const hairStyles = ['Tự nhiên', 'Tóc ngắn', 'Tóc nam', 'Xoăn nhẹ'];
export const cosmetics = { skin: [...DEFAULT_SKIN], hair: [...DEFAULT_HAIR], shirt: [...DEFAULT_SHIRT], accessory: ACCESSORY };

export function applyCosmetics(items = []) {
  const categoryMap = { da: 'skin', toc: 'hair', ao: 'shirt' };
  for (const [category, property] of Object.entries(categoryMap)) {
    const colors = items.filter(item => item.category === category && item.active !== false).sort((a, b) => String(a.key).localeCompare(String(b.key), 'vi', { numeric: true })).map(item => String(item.svg || '').match(/fill=["'](#[\da-f]{3,8})["']/i)?.[1]).filter(Boolean);
    const expected = property === 'skin' ? 5 : property === 'hair' ? 6 : 8;
    cosmetics[property] = colors.length >= expected ? colors.slice(0, expected) : property === 'skin' ? [...DEFAULT_SKIN] : property === 'hair' ? [...DEFAULT_HAIR] : [...DEFAULT_SHIRT];
  }
}

export function avatarSvg(look = {}, size = 180, extraClass = '') {
  const skin = cosmetics.skin[look.skin ?? 1];
  const hair = cosmetics.hair[look.hair ?? 0];
  const shirt = cosmetics.shirt[look.shirt ?? 0];
  const accessory = ACCESSORY[look.accessory ?? 0];
  const style = look.hairStyle ?? 0;
  const glasses = accessory === 'glasses' ? '<g fill="none" stroke="#49392f" stroke-width="2.6"><circle cx="42" cy="51" r="8.5"/><circle cx="68" cy="51" r="8.5"/><path d="M50 51h10M34 49l-5-3M76 49l5-3" stroke-linecap="round"/></g>' : '';
  const hat = accessory === 'hat' ? '<g stroke="#bd813f" stroke-width="1.4" stroke-linejoin="round"><path fill="#f4c86a" d="M28 31q1-19 26-21 25 2 28 21z"/><path fill="#e8a94e" d="M20 30q20-7 65 0 2 5-7 7H30q-9-1-10-7z"/><path fill="none" stroke="#ffe49a" d="M36 16q17-8 32 0"/></g>' : '';
  const mask = accessory === 'mask' ? '<g fill="none" stroke="#6c9e91" stroke-width="1.8" stroke-linecap="round"><path d="M37 57q-8-3-10 2m46-2q8-3 10 2"/></g><path fill="#b5d9cf" stroke="#6c9e91" stroke-width="1.4" stroke-linejoin="round" d="M35 55q20 8 40 0l-3 12q-17 8-34 0z"/>' : '';
  const clip = accessory === 'clip' ? '<g stroke="#d86d7d" stroke-width="1.3" stroke-linejoin="round"><path fill="#f08a99" d="M78 22q2 5 7 4-3 4 0 8-5-1-8 4-2-5-7-4 3-4 0-8 5 1 8-4z"/><circle cx="78" cy="30" r="2.2" fill="#ffd36d" stroke="#fff2c7"/></g>' : '';
  const hairBack = style === 1 || style === 2
    ? 'M23 48C20 22 33 8 55 8s36 14 32 41l1 12q-1 8-8 9l-5-17H35l-5 17q-8-1-8-9z'
    : style === 3
      ? 'M22 48C20 22 34 8 55 8s36 14 33 41l3 20q-3 13-10 15l-7-31H36l-7 31q-8-3-10-15z'
      : (look.hair ?? 0) % 3 === 1
    ? 'M23 48C20 22 33 8 55 8s36 14 32 41l2 23q0 12-9 15l-5-26H35l-6 26q-9-3-9-15z'
    : (look.hair ?? 0) % 3 === 2
      ? 'M23 48C20 22 33 8 55 8s36 14 32 41l3 29q-2 13-11 15l-5-33H36l-6 33q-10-2-11-15z'
      : 'M23 48C20 22 33 8 55 8s36 14 32 41l1 21q-1 10-8 12l-5-24H35l-5 24q-8-2-8-12z';
  const hairShape = style === 1
    ? 'M23 47C21 22 34 9 55 9s34 13 32 38Q76 45 69 34 61 40 55 39 47 40 40 35 33 41 23 47z'
    : style === 2
      ? 'M23 47C22 25 32 13 48 10q3-8 14-5 13 3 15 14 10 8 10 29Q75 44 71 32 62 39 51 38 37 38 24 34z'
      : style === 3
        ? 'M22 48q-1-8 5-13-2-9 7-12 2-11 13-10 6-9 15-3 12-5 16 7 12 2 10 14 8 7 1 18-8-2-10-12-5 9-12 7-8 10-16 2-8 8-14 2-6 4-15 0z'
        : (look.hair ?? 0) % 3 === 1
    ? 'M23 48C21 21 34 8 55 8s35 14 32 40Q76 44 67 30 59 41 49 39 36 37 25 31z'
    : (look.hair ?? 0) % 3 === 2
      ? 'M23 48C21 22 35 8 55 8s35 14 32 40Q77 45 72 34 65 44 57 40 49 37 47 32 39 44 32 39 27 36 23 48z'
      : 'M24 48C22 22 34 9 55 9s33 12 31 38Q75 42 68 23 57 36 42 38 33 39 25 34z';
  const ageLines = look.age ? '<path d="M34 57q5-3 10 0m22 0q5-3 10 0M47 77q8 3 16 0" fill="none" stroke="#aa755e" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>' : '';
  const facialHair = look.facialHair ? '<path d="M36 66q4 17 19 18 15-1 19-18-9 8-19 4-10 4-19-4z" fill="' + hair + '" opacity=".9"/>' : '';
  return `<svg class="avatar ${extraClass}" width="${size}" height="${size}" viewBox="0 0 110 130" role="img" aria-label="Nhân vật người chơi" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="55" cy="120" rx="39" ry="7" fill="#593b2c" opacity=".1"/>
    <path d="M18 119q1-36 37-36t37 36v3H18z" fill="${shirt}" stroke="#fff3e1" stroke-width="2"/>
    <path d="M44 75v15q11 10 22 0V75" fill="${skin}"/>
    <path d="${hairBack}" fill="${hair}"/>
    <ellipse cx="55" cy="48" rx="31" ry="35" fill="${skin}" stroke="#a86f55" stroke-width="1.4"/>
    <path d="${hairShape}" fill="${hair}"/>
    ${glasses}${hat}
    <g class="avatar-eyes" fill="#3d3029"><ellipse cx="43" cy="51" rx="2.7" ry="3.7"/><ellipse cx="67" cy="51" rx="2.7" ry="3.7"/></g>
    <path d="M54 53q-2 7 2 8" fill="none" stroke="#c88669" stroke-linecap="round" stroke-width="1.6"/>
    <path d="M48 67q7 7 14 0" fill="none" stroke="#a95352" stroke-linecap="round" stroke-width="2.8"/>
    <ellipse cx="36" cy="62" rx="5" ry="2.5" fill="#e89186" opacity=".55"/><ellipse cx="74" cy="62" rx="5" ry="2.5" fill="#e89186" opacity=".55"/>
    ${ageLines}${facialHair}${mask}${clip}
    <path d="M42 87q13 9 26 0" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
  </svg>`;
}

export function randomLook() {
  return { hair: Math.floor(Math.random() * cosmetics.hair.length), hairStyle: Math.floor(Math.random() * hairStyles.length), skin: Math.floor(Math.random() * cosmetics.skin.length), shirt: Math.floor(Math.random() * cosmetics.shirt.length), accessory: Math.floor(Math.random() * cosmetics.accessory.length) };
}
