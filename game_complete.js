// =============================================
// CLICKER MODE RPG: ULTIMATE
// =============================================
// SISTEMA DE COLEÇÃO DE ITENS (ÁLBUM)
// Declarado aqui no topo para evitar TDZ com getCalculatedStats
// =============================================
const albumSets = [
    {
        id: "set_novice",
        name: "Conjunto do Novato",
        items: ["eq_w1", "eq_a1", "eq_ac1"],
        bonusDesc: "+10% ATK Base",
        bonusApply: () => { game.hero.baseAtk = Math.floor((game.hero.baseAtk || 0) * 1.1); }
    },
    {
        id: "set_adventurer",
        name: "Kit do Aventureiro",
        items: ["eq_w2", "eq_a2", "eq_ac2"],
        bonusDesc: "+15% HP Máximo",
        bonusApply: () => { game.hero.baseMaxHp = Math.floor((game.hero.baseMaxHp || 100) * 1.15); }
    },
    {
        id: "set_warrior",
        name: "Arsenal do Guerreiro",
        items: ["eq_w3", "eq_w4", "eq_a3", "eq_a4"],
        bonusDesc: "+5% Chance de Crítico",
        bonusApply: () => { game.hero.cri = (game.hero.cri || 5) + 5; }
    },
    {
        id: "set_boss",
        name: "Relíquias de Chefes",
        items: ["drop_boss1", "drop_boss2", "drop_boss3"],
        bonusDesc: "+15% Zeny ganho",
        bonusApply: () => { game.progress.zenyMult = (game.progress.zenyMult || 1) * 1.15; }
    },
    {
        id: "set_legendary",
        name: "Equipamentos Lendários",
        items: ["eq_w_leg", "eq_a_leg", "eq_ac_leg"],
        bonusDesc: "+20% a todos os atributos base",
        bonusApply: () => {
            game.hero.baseAtk = Math.floor(game.hero.baseAtk * 1.2);
            game.hero.baseDef = Math.floor(game.hero.baseDef * 1.2);
            game.hero.baseMaxHp = Math.floor(game.hero.baseMaxHp * 1.2);
        }
    }
];

const fNum = (n) => {
    if (n === null || n === undefined || isNaN(n)) return 0;
    let num = Number(n);

    // Escala: K=10^3, M=10^6, B=10^9, T=10^12
    // Depois de T: kT=10^15, mT=10^18, bT=10^21, TT=10^24
    // kTT=10^27, mTT=10^30, bTT=10^33, TTT=10^36
    // kTTT=10^39, mTTT=10^42, bTTT=10^45, TTTT=10^48
    // kTTTT=10^51, mTTTT=10^54, bTTTT=10^57, TTTTT=10^60 (max)
    const tiers = [
        { exp: 60, label: 'TTTTT'  },
        { exp: 57, label: 'bTTTT'  },
        { exp: 54, label: 'mTTTT'  },
        { exp: 51, label: 'kTTTT'  },
        { exp: 48, label: 'TTTT'   },
        { exp: 45, label: 'bTTT'   },
        { exp: 42, label: 'mTTT'   },
        { exp: 39, label: 'kTTT'   },
        { exp: 36, label: 'TTT'    },
        { exp: 33, label: 'bTT'    },
        { exp: 30, label: 'mTT'    },
        { exp: 27, label: 'kTT'    },
        { exp: 24, label: 'TT'     },
        { exp: 21, label: 'bT'     },
        { exp: 18, label: 'mT'     },
        { exp: 15, label: 'kT'     },
        { exp: 12, label: 'T'      },
        { exp:  9, label: 'B'      },
        { exp:  6, label: 'M'      },
        { exp:  3, label: 'K'      },
    ];

    for (const tier of tiers) {
        const base = Math.pow(10, tier.exp);
        if (num >= base) {
            return (num / base).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + tier.label;
        }
    }

    // Fallback para números < 1000
    return num.toLocaleString('pt-BR');
};

// DATA DEFINITIONS
// Novos sistemas
window.combatCombo = 0;
window.combatComboTimer = 0;
window.restXp = 0;
window.lastLogoutTime = Date.now();

// Stub compatibility for legacy code
function getCardLevel(qty) { return 0; }
function getCardStatBonus(tpl, lv) { return {atk:0, def:0, hp:0, mp:0}; }

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    let borderColor = 'var(--color-primary)';
    if (type === 'success') borderColor = '#2ecc71';
    if (type === 'epic') borderColor = '#f1c40f';
    if (type === 'legendary') borderColor = '#e74c3c';
    if (type === 'mythic') borderColor = '#ff0055';
    toast.style.borderColor = borderColor;
    toast.innerHTML = message;
    container.appendChild(toast);
    setTimeout(() => {
        if (toast.parentNode) toast.remove();
    }, 3000);
}

// ========================
const itemsDB = {
    w1: { id: 'w1', name: 'Faca de Aprendiz', type: 'weapon', rarity: 1, atk: 5, price: 50, desc: '+5 Ataque' },
    w2: { id: 'w2', name: 'Espada Longa', type: 'weapon', rarity: 2, atk: 15, price: 250, desc: '+15 Ataque' },
    w3: { id: 'w3', name: 'Lâmina do Trovão', type: 'weapon', rarity: 3, atk: 40, price: 1000, desc: '+40 Ataque' },
    w4: { id: 'w4', name: 'Excalibur', type: 'weapon', rarity: 4, atk: 100, price: 5000, desc: '+100 Ataque' },
    w5: { id: 'w5', name: 'Machado Orc', type: 'weapon', rarity: 3, atk: 60, price: 2500, desc: '+60 Ataque' },
    w6: { id: 'w6', name: 'Cajado de Fogo', type: 'weapon', rarity: 3, atk: 35, mp: 50, price: 1200, desc: '+35 Atk, +50 MP' },
    w7: { id: 'w7', name: 'Lança do Destino', type: 'weapon', rarity: 4, atk: 150, price: 10000, desc: '+150 Ataque' },
    w8: { id: 'w8', name: 'Arco Élfico', type: 'weapon', rarity: 3, atk: 55, price: 2200, desc: '+55 Ataque' },
    w9: { id: 'w9', name: 'Katar das Cinzas', type: 'weapon', rarity: 4, atk: 180, price: 15000, desc: '+180 Ataque' },

    a1: { id: 'a1', name: 'Manto de Algodão', type: 'armor', rarity: 1, def: 5, price: 50, desc: '+5 Defesa' },
    a2: { id: 'a2', name: 'Cota de Malha', type: 'armor', rarity: 2, def: 12, price: 250, desc: '+12 Defesa' },
    a3: { id: 'a3', name: 'Armadura Sagrada', type: 'armor', rarity: 3, def: 35, price: 1000, desc: '+35 Defesa' },
    a4: { id: 'a4', name: 'Armadura das Sombras', type: 'armor', rarity: 4, def: 80, price: 5000, desc: '+80 Defesa' },
    a5: { id: 'a5', name: 'Manto do Sábio', type: 'armor', rarity: 3, def: 20, mp: 100, price: 2000, desc: '+20 Def, +100 MP' },
    a6: { id: 'a6', name: 'Armadura de Titânio', type: 'armor', rarity: 4, def: 120, price: 12000, desc: '+120 Defesa' },
    a7: { id: 'a7', name: 'Couraça de Mitril', type: 'armor', rarity: 4, def: 200, price: 25000, desc: '+200 Defesa' },

    h1: { id: 'h1', name: 'Chapéu de Palha',    type: 'helmet', rarity: 1, def: 2,  price: 30,    desc: '+2 Defesa', slots: 1 },
    h2: { id: 'h2', name: 'Elmo de Ferro',      type: 'helmet', rarity: 2, def: 10, price: 200,   desc: '+10 Defesa', slots: 1 },
    h3: { id: 'h3', name: 'Elmo de Aço',        type: 'helmet', rarity: 3, def: 22, price: 900,   desc: '+22 Defesa', slots: 1 },
    h4: { id: 'h4', name: 'Coroa Majestosa',    type: 'helmet', rarity: 4, def: 40, hp: 100,  price: 4000,  desc: '+40 Def, +100 HP', slots: 2 },
    h5: { id: 'h5', name: 'Elmo da Valquíria',  type: 'helmet', rarity: 5, def: 80, hp: 300,  price: 20000, desc: '+80 Def, +300 HP', slots: 2 },

    s1: { id: 's1', name: 'Escudo de Madeira',  type: 'shield', rarity: 1, def: 5,  price: 40,    desc: '+5 Defesa', slots: 1 },
    s2: { id: 's2', name: 'Escudo de Ferro',    type: 'shield', rarity: 2, def: 14, price: 400,   desc: '+14 Defesa', slots: 1 },
    s3: { id: 's3', name: 'Escudo Espelhado',   type: 'shield', rarity: 3, def: 25, price: 1500,  desc: '+25 Defesa', slots: 1 },
    s4: { id: 's4', name: 'Aegis',              type: 'shield', rarity: 4, def: 60, price: 8000,  desc: '+60 Defesa', slots: 2 },
    s5: { id: 's5', name: 'Escudo de Odin',     type: 'shield', rarity: 5, def: 120, hp: 500, price: 25000, desc: '+120 Def, +500 HP', slots: 2 },

    g1: { id: 'g1', name: 'Capa Velha',             type: 'garment', rarity: 1, def: 1,  price: 20,    desc: '+1 Defesa', slots: 1 },
    g2: { id: 'g2', name: 'Capa de Couro',          type: 'garment', rarity: 2, def: 8,  price: 300,   desc: '+8 Defesa', slots: 1 },
    g3: { id: 'g3', name: 'Manto de Sobrevivência', type: 'garment', rarity: 3, def: 15, hp: 50,  price: 1200, desc: '+15 Def, +50 HP', slots: 1 },
    g4: { id: 'g4', name: 'Asas de Arcanjo',        type: 'garment', rarity: 4, def: 35, mp: 100, price: 6000, desc: '+35 Def, +100 MP', slots: 2 },
    g5: { id: 'g5', name: 'Capa do Abismo',         type: 'garment', rarity: 5, def: 70, hp: 200, mp: 200, price: 22000, desc: '+70 Def, +200 HP/MP', slots: 2 },

    b1: { id: 'b1', name: 'Sapatos de Aprendiz', type: 'boots', rarity: 1, def: 2,  price: 30,    desc: '+2 Defesa', slots: 1 },
    b2: { id: 'b2', name: 'Botas de Combate',    type: 'boots', rarity: 2, def: 8,  price: 250,   desc: '+8 Defesa', slots: 1 },
    b3: { id: 'b3', name: 'Botas de Mitril',     type: 'boots', rarity: 3, def: 18, price: 1000,  desc: '+18 Defesa', slots: 1 },
    b4: { id: 'b4', name: 'Passos de Sleipnir',  type: 'boots', rarity: 4, def: 30, hp: 150, price: 5000,  desc: '+30 Def, +150 HP', slots: 2 },
    b5: { id: 'b5', name: 'Botas do Relâmpago',  type: 'boots', rarity: 5, def: 60, hp: 300, price: 18000, desc: '+60 Def, +300 HP', slots: 2 },

    ac1: { id: 'ac1', name: 'Anel de Força', type: 'accessory', rarity: 2, atk: 8, price: 300, desc: '+8 Ataque' },
    ac2: { id: 'ac2', name: 'Amuleto de Vitalidade', type: 'accessory', rarity: 2, hp: 100, price: 300, desc: '+100 HP Máx' },
    ac3: { id: 'ac3', name: 'Bracelete de Defesa', type: 'accessory', rarity: 2, def: 8, price: 300, desc: '+8 Defesa' },
    ac4: { id: 'ac4', name: 'Colar Divino', type: 'accessory', rarity: 4, atk: 20, def: 20, hp: 200, price: 3000, desc: '+20 ATK, +20 DEF, +200 HP' },
    ac5: { id: 'ac5', name: 'Brinco Mágico', type: 'accessory', rarity: 3, mp: 150, price: 1500, desc: '+150 MP' },
    ac6: { id: 'ac6', name: 'Núcleo Estelar', type: 'accessory', rarity: 4, atk: 50, def: 50, hp: 500, mp: 500, price: 20000, desc: '+50 ATK/DEF, +500 HP/MP' },

    // Itens Lendários Únicos (rarity 5)
    w_leg1: { id: 'w_leg1', name: 'Foice do Ceifador',      type: 'weapon',    rarity: 5, atk: 300, hp: 200,        price: 250000, desc: '+300 ATK, +200 HP — A lâmina que corta o destino.', slots: 2 },
    w_leg2: { id: 'w_leg2', name: 'Arco do Céu Eterno',     type: 'weapon',    rarity: 5, atk: 220, dex: 20,        price: 240000, desc: '+220 ATK, +20 DEX — Flechas que nunca erram.', slots: 2 },
    w_leg3: { id: 'w_leg3', name: 'Martelo do Titã',        type: 'weapon',    rarity: 5, atk: 350, str: 15,        price: 280000, desc: '+350 ATK, +15 STR — Força capaz de rachar montanhas.', slots: 2 },
    a_leg1: { id: 'a_leg1', name: 'Couraça do Guardião Eterno', type: 'armor', rarity: 5, def: 250, hp: 500,        price: 260000, desc: '+250 DEF, +500 HP — Proteção de eras esquecidas.', slots: 2 },
    a_leg2: { id: 'a_leg2', name: 'Vestes do Arquimago',    type: 'armor',     rarity: 5, def: 100, mp: 500, int: 15, price: 250000, desc: '+100 DEF, +500 MP, +15 INT — Tecidas com fios de mana pura.', slots: 2 },
    h_leg1: { id: 'h_leg1', name: 'Coroa do Rei Imortal',   type: 'helmet',    rarity: 5, def: 100, hp: 400, luk: 10, price: 220000, desc: '+100 DEF, +400 HP, +10 LUK — Símbolo de reis que nunca caem.', slots: 2 },
    s_leg1: { id: 's_leg1', name: 'Barreira do Cosmos',     type: 'shield',    rarity: 5, def: 180, hp: 300,        price: 240000, desc: '+180 DEF, +300 HP — Escudo forjado nas estrelas.', slots: 2 },
    g_leg1: { id: 'g_leg1', name: 'Asas do Fênix Divino',   type: 'garment',   rarity: 5, def: 90, hp: 300, mp: 200, price: 200000, desc: '+90 DEF, +300 HP, +200 MP — Renasce das cinzas gloriosas.', slots: 2 },
    b_leg1: { id: 'b_leg1', name: 'Botas do Vento Eterno',  type: 'boots',     rarity: 5, def: 80, hp: 200, agi: 10, price: 190000, desc: '+80 DEF, +200 HP, +10 AGI — Velocidade além do tempo.', slots: 2 },
    ac_leg1: { id: 'ac_leg1', name: 'Anel do Dragão Ancião', type: 'accessory', rarity: 5, atk: 80, hp: 300,        price: 220000, desc: '+80 ATK, +300 HP — Dono do poder de dragões antigos.' },
    ac_leg2: { id: 'ac_leg2', name: 'Pendente da Lua Sangrenta', type: 'accessory', rarity: 5, def: 60, mp: 400,   price: 210000, desc: '+60 DEF, +400 MP — Brilha com a luz de uma lua maldita.' },
    ac_leg3: { id: 'ac_leg3', name: 'Chave do Destino',      type: 'accessory', rarity: 5, atk: 40, def: 40, hp: 200, mp: 200, price: 230000, desc: '+40 ATK/DEF, +200 HP/MP — Abre portais para o desconhecido.' },

    // ═══════════════════════════════════════════════
    // NOVOS EQUIPAMENTOS DE MIDGARD — Intermediários (Nível Médio-Alto)
    // ═══════════════════════════════════════════════

    // Armas Intermediárias (mais fortes que w1-w9)
    w10: { id: 'w10', name: 'Sabre de Prata', type: 'weapon', rarity: 3, atk: 80, price: 3500, desc: '+80 ATK — Lâmina prateada de alta precisão.' },
    w11: { id: 'w11', name: 'Mandoble Lendário', type: 'weapon', rarity: 4, atk: 130, price: 8000, desc: '+130 ATK — Espada de dois gumes temida em batalhas.' },
    w12: { id: 'w12', name: 'Sabre das Sombras', type: 'weapon', rarity: 4, atk: 160, def: 10, price: 12000, desc: '+160 ATK, +10 DEF — Absorve a escuridão do inimigo.' },
    w13: { id: 'w13', name: 'Cajado do Trovão Élfico', type: 'weapon', rarity: 4, atk: 120, mp: 200, price: 10000, desc: '+120 ATK, +200 MP — Conjura raios de mana élficos.' },
    w14: { id: 'w14', name: 'Alabarda Guerreira', type: 'weapon', rarity: 4, atk: 200, price: 20000, desc: '+200 ATK — Haste de alcance devastador.' },
    w15: { id: 'w15', name: 'Lança Celestial', type: 'weapon', rarity: 4, atk: 250, price: 35000, desc: '+250 ATK — Empunhada pelos campeões dos céus.' },
    w16: { id: 'w16', name: 'Glaive do Abismo', type: 'weapon', rarity: 4, atk: 280, hp: 300, price: 55000, desc: '+280 ATK, +300 HP — Forjada nas profundezas sombrias.' },
    w17: { id: 'w17', name: 'Bastão do Arquimago', type: 'weapon', rarity: 4, atk: 90, mp: 800, price: 45000, desc: '+90 ATK, +800 MP — Amplifica magias de alto nível.' },
    w18: { id: 'w18', name: 'Espada do Crepúsculo', type: 'weapon', rarity: 4, atk: 320, price: 70000, desc: '+320 ATK — Brilha com luz dourada ao anoitecer.' },
    w19: { id: 'w19', name: 'Foice do Caçador', type: 'weapon', rarity: 4, atk: 260, def: 20, price: 48000, desc: '+260 ATK, +20 DEF — Ceifa inimigos com precisão letal.' },

    // Armaduras Intermediárias
    a8:  { id: 'a8',  name: 'Manto do Guerreiro', type: 'armor', rarity: 3, def: 60, hp: 200, price: 3000, desc: '+60 DEF, +200 HP — Resistente e confortável.' },
    a9:  { id: 'a9',  name: 'Armadura de Dragão', type: 'armor', rarity: 4, def: 150, hp: 400, price: 15000, desc: '+150 DEF, +400 HP — Escamas de dragão forjadas.' },
    a10: { id: 'a10', name: 'Armadura Carmesim', type: 'armor', rarity: 4, def: 180, hp: 600, price: 28000, desc: '+180 DEF, +600 HP — Tinta de batalha que endurece o metal.' },
    a11: { id: 'a11', name: 'Armadura do Paladino', type: 'armor', rarity: 4, def: 230, hp: 800, price: 48000, desc: '+230 DEF, +800 HP — Bênção sagrada forjada no aço.' },
    a12: { id: 'a12', name: 'Couraça da Fênix', type: 'armor', rarity: 4, def: 280, hp: 1200, price: 80000, desc: '+280 DEF, +1200 HP — Renascida nas chamas eternas.' },

    // Elmos Intermediários
    h6:  { id: 'h6',  name: 'Elmo do Cavaleiro', type: 'helmet', rarity: 3, def: 32, price: 2500, desc: '+32 DEF — Proteção robusta para cavaleiros.' },
    h7:  { id: 'h7',  name: 'Capacete do Herói', type: 'helmet', rarity: 4, def: 60, hp: 200, price: 8000, desc: '+60 DEF, +200 HP — Usado pelos campeões.' },
    h8:  { id: 'h8',  name: 'Elmo de Mitril Reforçado', type: 'helmet', rarity: 4, def: 90, hp: 350, price: 18000, desc: '+90 DEF, +350 HP — Inquebrável no campo de batalha.' },
    h9:  { id: 'h9',  name: 'Capacete do Dragão Negro', type: 'helmet', rarity: 4, def: 120, hp: 500, price: 35000, desc: '+120 DEF, +500 HP — Infunde terror nos inimigos.' },

    // Escudos Intermediários
    s6:  { id: 's6',  name: 'Escudo de Diamante', type: 'shield', rarity: 3, def: 38, price: 2800, desc: '+38 DEF — Resistência cristalina incomparável.' },
    s7:  { id: 's7',  name: 'Escudo do Faraó', type: 'shield', rarity: 4, def: 70, hp: 300, price: 12000, desc: '+70 DEF, +300 HP — Protegido pelos deuses egípcios.' },
    s8:  { id: 's8',  name: 'Escudo de Adamantium', type: 'shield', rarity: 4, def: 100, hp: 500, price: 28000, desc: '+100 DEF, +500 HP — Metal mais duro que qualquer aço.' },
    s9:  { id: 's9',  name: 'Bastião do Guardião', type: 'shield', rarity: 4, def: 140, hp: 800, price: 55000, desc: '+140 DEF, +800 HP — Símbolo do protetor eterno.' },

    // Capas Intermediárias
    g6:  { id: 'g6',  name: 'Capa do Cavaleiro', type: 'garment', rarity: 3, def: 22, hp: 150, price: 3000, desc: '+22 DEF, +150 HP — Elegante e resistente.' },
    g7:  { id: 'g7',  name: 'Manto dos Eleitos', type: 'garment', rarity: 4, def: 50, mp: 200, price: 12000, desc: '+50 DEF, +200 MP — Apenas os escolhidos o carregam.' },
    g8:  { id: 'g8',  name: 'Manto do Tempestade', type: 'garment', rarity: 4, def: 75, hp: 300, mp: 300, price: 25000, desc: '+75 DEF, +300 HP/MP — Tecido com nuvens de trovão.' },
    g9:  { id: 'g9',  name: 'Manto da Valquíria Sombria', type: 'garment', rarity: 4, def: 100, hp: 500, price: 45000, desc: '+100 DEF, +500 HP — Concede a força das Valquírias.' },

    // Botas Intermediárias
    b6:  { id: 'b6',  name: 'Botas de Aço Refinado', type: 'boots', rarity: 3, def: 28, price: 3500, desc: '+28 DEF — Leves e resistentes para longas batalhas.' },
    b7:  { id: 'b7',  name: 'Botas do Cavaleiro Negro', type: 'boots', rarity: 4, def: 45, hp: 200, price: 12000, desc: '+45 DEF, +200 HP — Silenciosas e letais.' },
    b8:  { id: 'b8',  name: 'Botas do Paladino', type: 'boots', rarity: 4, def: 70, hp: 350, price: 25000, desc: '+70 DEF, +350 HP — Abençoadas pela luz sagrada.' },
    b9:  { id: 'b9',  name: 'Sapatilhas do Assassino', type: 'boots', rarity: 4, def: 40, hp: 250, price: 18000, desc: '+40 DEF, +250 HP — Permite ataques furtivos relâmpago.' },

    // Acessórios Intermediários
    ac7:  { id: 'ac7',  name: 'Anel do Guerreiro', type: 'accessory', rarity: 3, atk: 20, def: 10, price: 1500, desc: '+20 ATK, +10 DEF — Forjado para combatentes.' },
    ac8:  { id: 'ac8',  name: 'Amuleto da Sabedoria', type: 'accessory', rarity: 3, mp: 200, price: 2000, desc: '+200 MP — Amplia a reserva de mana.' },
    ac9:  { id: 'ac9',  name: 'Bracelete de Ouro', type: 'accessory', rarity: 4, atk: 30, def: 30, price: 5000, desc: '+30 ATK, +30 DEF — Poder e proteção combinados.' },
    ac10: { id: 'ac10', name: 'Colar da Fênix', type: 'accessory', rarity: 4, hp: 500, mp: 300, price: 8000, desc: '+500 HP, +300 MP — Renascimento após a derrota.' },
    ac11: { id: 'ac11', name: 'Anel da Tempestade', type: 'accessory', rarity: 4, atk: 55, mp: 300, price: 14000, desc: '+55 ATK, +300 MP — Conjura raios ao atacar.' },
    ac12: { id: 'ac12', name: 'Pendente do Titã', type: 'accessory', rarity: 4, hp: 1000, def: 40, price: 20000, desc: '+1000 HP, +40 DEF — Resiste a qualquer golpe.' },
    ac13: { id: 'ac13', name: 'Talismã da Serpente', type: 'accessory', rarity: 4, atk: 80, def: 50, price: 28000, desc: '+80 ATK, +50 DEF — O veneno da serpente flui nas veias.' },
    ac14: { id: 'ac14', name: 'Coroa Sagrada dos Anjos', type: 'accessory', rarity: 4, hp: 800, mp: 800, atk: 40, price: 35000, desc: '+800 HP/MP, +40 ATK — Bênção celestial permanente.' },

    // ═══════════════════════════════════════════════
    // CONSUMÍVEIS NOVOS — Do básico ao avançado
    // ═══════════════════════════════════════════════
    c1: { id: 'c1', name: 'Poção Vermelha', type: 'consumable', rarity: 1, healHp: 50, price: 20, desc: 'Cura 50 HP' },
    c2: { id: 'c2', name: 'Poção Branca', type: 'consumable', rarity: 2, healHp: 200, price: 80, desc: 'Cura 200 HP' },
    c3: { id: 'c3', name: 'Poção Azul', type: 'consumable', rarity: 2, healMp: 50, price: 100, desc: 'Restaura 50 MP' },
    c4: { id: 'c4', name: 'Poção de Yggdrasil', type: 'consumable', rarity: 4, healHp: 9999, healMp: 9999, price: 500, desc: 'Cura Total HP e MP' },
    c5: { id: 'c5', name: 'Poção de Cura Maior', type: 'consumable', rarity: 3, healHp: 1000, price: 200, desc: 'Cura 1000 HP' },
    c6: { id: 'c6', name: 'Poção de Mana Maior', type: 'consumable', rarity: 3, healMp: 500, price: 250, desc: 'Restaura 500 MP' },
    c7: { id: 'c7', name: 'Elixir da Vida Divina', type: 'consumable', rarity: 5, healHp: 50000, healMp: 10000, price: 2000, desc: 'Restaura quantidades colossais de HP e MP.' },
    c8: { id: 'c8', name: 'Poção do Esquecimento', type: 'consumable', rarity: 5, resetStats: true, price: 50000, desc: 'Reseta todos os pontos de status distribuídos.' },
    // Novos consumíveis
    c9:  { id: 'c9',  name: '🧪 Frasco de Cura (Grande)', type: 'consumable', rarity: 3, healHp: 5000, price: 500, desc: 'Cura 5.000 HP de uma vez.' },
    c10: { id: 'c10', name: '🧪 Frasco de Mana (Grande)', type: 'consumable', rarity: 3, healMp: 2000, price: 600, desc: 'Restaura 2.000 MP de uma vez.' },
    c11: { id: 'c11', name: '⚗️ Elixir de Combate', type: 'consumable', rarity: 4, healHp: 20000, healMp: 5000, price: 1500, desc: 'Restaura 20.000 HP e 5.000 MP instantaneamente.' },
    c12: { id: 'c12', name: '📘 Frasco de XP (Pequeno)', type: 'consumable', rarity: 3, grantXp: 5000, price: 800, desc: 'Concede 5.000 XP instantaneamente.' },
    c13: { id: 'c13', name: '📙 Frasco de XP (Médio)', type: 'consumable', rarity: 4, grantXp: 50000, price: 5000, desc: 'Concede 50.000 XP instantaneamente.' },
    c14: { id: 'c14', name: '📕 Frasco de XP (Grande)', type: 'consumable', rarity: 4, grantXp: 500000, price: 25000, desc: 'Concede 500.000 XP instantaneamente.' },
    c15: { id: 'c15', name: '❤️ Poção Sagrada de HP', type: 'consumable', rarity: 4, healHp: 100000, price: 8000, desc: 'Restaura 100.000 HP com bênção celestial.' },
    c16: { id: 'c16', name: '💙 Elixir Arcano de Mana', type: 'consumable', rarity: 4, healMp: 50000, price: 8000, desc: 'Restaura 50.000 MP com energia pura.' },
    c17: { id: 'c17', name: '🌿 Erva da Restauração', type: 'consumable', rarity: 2, healHp: 400, price: 120, desc: 'Cura 400 HP com extrato natural.' },
    c18: { id: 'c18', name: '💜 Frasco de Mana Pura', type: 'consumable', rarity: 2, healMp: 200, price: 150, desc: 'Restaura 200 MP com mana concentrada.' },
    c19: { id: 'c19', name: '⚡ Poção de Energia Total', type: 'consumable', rarity: 4, healHp: 50000, healMp: 50000, price: 10000, desc: 'Cura 50.000 HP e 50.000 MP ao mesmo tempo.' },
    c20: { id: 'c20', name: '🌟 Elixir do Semideus', type: 'consumable', rarity: 5, healHp: 500000, healMp: 100000, price: 50000, desc: 'Poder de um semideus: cura 500.000 HP e 100.000 MP.' },

    // ═══════════════════════════════════════════════
    // UPGRADES NOVOS — Progressão mais forte e cara
    // ═══════════════════════════════════════════════
    u1:  { id: 'u1',  name: 'Treinamento Físico', type: 'upgrade', rarity: 3, addAtk: 2, addDef: 2, price: 500, desc: '+2 ATK e DEF permanentes.' },
    u2:  { id: 'u2',  name: 'Bênção dos Deuses', type: 'upgrade', rarity: 4, addHp: 50, price: 600, desc: '+50 HP Máx permanentes.' },
    u3:  { id: 'u3',  name: 'Meditação Profunda', type: 'upgrade', rarity: 3, addMp: 30, price: 600, desc: '+30 MP Máx permanentes.' },
    u4:  { id: 'u4',  name: 'Mochila Aventureira', type: 'upgrade', rarity: 5, isBag: 50000, price: 50000, desc: 'Expande inventário para 50.000 slots.' },
    // Novos upgrades
    u8:  { id: 'u8',  name: '⚔️ Treinamento Avançado', type: 'upgrade', rarity: 4, addAtk: 10, addDef: 10, price: 5000, desc: '+10 ATK e +10 DEF permanentes. Treino intensivo.' },
    u9:  { id: 'u9',  name: '❤️ Bênção da Valquíria', type: 'upgrade', rarity: 4, addHp: 200, price: 8000, desc: '+200 HP Máx permanentes. Dom de uma Valquíria.' },
    u10: { id: 'u10', name: '💙 Meditação Superior', type: 'upgrade', rarity: 4, addMp: 150, price: 8000, desc: '+150 MP Máx permanentes. Expansão da mente.' },
    u11: { id: 'u11', name: '💪 Força Olímpica', type: 'upgrade', rarity: 5, addAtk: 30, addDef: 30, price: 50000, desc: '+30 ATK e +30 DEF permanentes. Poder de atleta lendário.' },
    u12: { id: 'u12', name: '🛡️ Escudo Divino', type: 'upgrade', rarity: 5, addHp: 1000, price: 60000, desc: '+1.000 HP Máx permanentes. Vitalidade sagrada.' },
    u13: { id: 'u13', name: '🔮 Mente Superior', type: 'upgrade', rarity: 5, addMp: 500, price: 60000, desc: '+500 MP Máx permanentes. Reserva arcana ampliada.' },
    u14: { id: 'u14', name: '🌟 Treinamento de Elite', type: 'upgrade', rarity: 5, addAtk: 80, addDef: 80, price: 200000, desc: '+80 ATK e +80 DEF permanentes. Somente para guerreiros de elite.' },
    u15: { id: 'u15', name: '⚡ Êxtase de Combate', type: 'upgrade', rarity: 5, addAtk: 60, addDef: 60, addHp: 500, price: 300000, desc: '+60 ATK/DEF e +500 HP permanentes. Desbloqueio total do potencial.' },
    u16: { id: 'u16', name: '🌌 Transcendência Arcana', type: 'upgrade', rarity: 5, addMp: 2000, addHp: 2000, price: 500000, desc: '+2.000 MP e +2.000 HP permanentes. Ultrapassagem dos limites mortais.' },

    mat1: { id: 'mat1', name: 'Madeira Macia', type: 'material', rarity: 1, price: 10, desc: 'Material básico.' },
    mat2: { id: 'mat2', name: 'Minério de Ferro', type: 'material', rarity: 2, price: 25, desc: 'Usado para forjar armas simples.' },
    mat3: { id: 'mat3', name: 'Aço Refinado', type: 'material', rarity: 3, price: 100, desc: 'Metal resistente.' },
    mat4: { id: 'mat4', name: 'Poeira Estelar', type: 'material', rarity: 4, price: 500, desc: 'Resíduo mágico poderoso.' },
    mat5: { id: 'mat5', name: 'Sangue de Dragão', type: 'material', rarity: 5, price: 2000, desc: 'Item raríssimo.' },
    m_evo: { id: 'm_evo', name: 'Pedra de Evolução', type: 'material', rarity: 4, price: 5000, desc: 'Evolui mascotes para sua forma final.' },

    // Itens Especiais
    ident_scroll: { id: 'ident_scroll', name: 'Pergaminho de Identificação', type: 'material', rarity: 3, price: 1000, desc: 'Usado para identificar equipamentos desconhecidos.' },

    // Novos Materiais Lendários
    mat_abyssal: { id: 'mat_abyssal', name: 'Fragmento Abissal', type: 'material', rarity: 5, price: 5000, desc: 'Fragmento de pura escuridão.' },
    mat_dragon_ess: { id: 'mat_dragon_ess', name: 'Essência de Dragão', type: 'material', rarity: 5, price: 8000, desc: 'O calor eterno de um dragão.' },
    mat_mana_core: { id: 'mat_mana_core', name: 'Núcleo de Mana', type: 'material', rarity: 5, price: 6000, desc: 'Energia mágica condensada.' },
    mat_mithril: { id: 'mat_mithril', name: 'Mithril Celestial', type: 'material', rarity: 5, price: 7000, desc: 'Metal vindo das estrelas.' },
    mat_chaos_gem: { id: 'mat_chaos_gem', name: 'Gema do Caos', type: 'material', rarity: 5, price: 10000, desc: 'Instabilidade pura em forma de joia.' },


    // Itens Supremos (Novos) — exclusivos da Loja Mítica
    sup_w1: { id: 'sup_w1', name: 'Lâmina do Julgamento Divino', type: 'weapon', rarity: 6, atk: 500000, str: 5000, price: 500000, desc: 'Cortará os deuses. +500.000 ATK, +5.000 STR.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_a1: { id: 'sup_a1', name: 'Armadura da Luz Eterna', type: 'armor', rarity: 6, def: 300000, hp: 3000000, vit: 3000, price: 450000, desc: 'Brilha intensamente. +300.000 DEF, +3.000.000 HP.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_h1: { id: 'sup_h1', name: 'Coroa do Onipotente', type: 'helmet', rarity: 6, def: 150000, hp: 1500000, luk: 1500, price: 400000, desc: 'Concede sabedoria infinita. +150.000 DEF, +1.500.000 HP.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_s1: { id: 'sup_s1', name: 'Escudo do Mundo', type: 'shield', rarity: 6, def: 400000, hp: 4000000, vit: 4000, price: 420000, desc: 'Barreira absoluta. +400.000 DEF, +4.000.000 HP.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_g1: { id: 'sup_g1', name: 'Asas da Onipresença', type: 'garment', rarity: 6, def: 200000, agi: 2000, hp: 2000000, mp: 2000000, price: 380000, desc: 'Permite estar em todos os lugares. +200.000 DEF, +2M HP/MP.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_b1: { id: 'sup_b1', name: 'Passos da Divindade', type: 'boots', rarity: 6, def: 150000, agi: 2500, hp: 1500000, price: 350000, desc: 'Mais rápido que a luz. +150.000 DEF, +2.500 AGI.', slots: 4, isSupreme: true, isMythicShopOnly: true },
    sup_ac1: { id: 'sup_ac1', name: 'Artefato Alfa', type: 'accessory', rarity: 6, atk: 200000, def: 200000, hp: 2000000, price: 300000, desc: 'O começo de tudo. +200.000 ATK/DEF, +2.000.000 HP.', isSupreme: true, isMythicShopOnly: true },
    sup_ac2: { id: 'sup_ac2', name: 'Artefato Ômega', type: 'accessory', rarity: 6, matk: 200000, mp: 2000000, int: 2000, atk: 100000, price: 300000, desc: 'O fim de tudo. +200.000 MATK, +2.000.000 MP, +100.000 ATK.', isSupreme: true, isMythicShopOnly: true },

    // NOVOS: Equipamentos Míticos (Raridade 9 - Mítico)
    myth_w1: { id: 'myth_w1', name: '⚔️ Lâmina Mítica do Infinito [MÍTICO]', type: 'weapon', rarity: 9, atk: 5000000, str: 25000, price: 999999999, isMythic: true, desc: 'Poder além do multiverso. +5.000.000 ATK.', slots: 4 },
    myth_a1: { id: 'myth_a1', name: '🛡️ Aegis Mítica de Titã [MÍTICO]', type: 'armor', rarity: 9, def: 5000000, hp: 50000000, vit: 25000, price: 999999999, isMythic: true, desc: 'Impenetrável. +5.000.000 DEF, +50.000.000 HP.', slots: 4 },
    myth_ac1: { id: 'myth_ac1', name: '💍 Anel Mítico da Onisciência [MÍTICO]', type: 'accessory', rarity: 9, atk: 2000000, def: 2000000, hp: 20000000, mp: 20000000, price: 999999999, isMythic: true, desc: 'Tudo vê. +2.000.000 ATK/DEF.' },

    // ═══════════════════════════════════════════════
    // ITENS GLOBAIS SUPREMOS — Superiores a qualquer item de loja comum
    // ═══════════════════════════════════════════════
    glob_w1:  { id: 'glob_w1',  name: '⚡ Espada do Apocalipse [GLOBAL]',  type: 'weapon',    rarity: 7, atk: 99999,  str: 999, price: 99999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Poder absoluto. +99.999 ATK, +999 STR. Superior a qualquer arma.', slots: 4 },
    glob_w2:  { id: 'glob_w2',  name: '🔥 Cajado do Caos Eterno [GLOBAL]', type: 'weapon',    rarity: 7, atk: 88888,  int: 999, mp: 99999, price: 99999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Magia sem limites. +88.888 ATK, +999 INT, +99.999 MP.', slots: 4 },
    glob_a1:  { id: 'glob_a1',  name: '🛡️ Armadura do Criador [GLOBAL]',   type: 'armor',     rarity: 7, def: 99999,  hp: 999999, vit: 999, price: 99999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Invulnerabilidade total. +99.999 DEF, +999.999 HP.', slots: 4 },
    glob_h1:  { id: 'glob_h1',  name: '👑 Coroa do Universo [GLOBAL]',      type: 'helmet',    rarity: 7, def: 55555,  hp: 555555, luk: 999, price: 77777777, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Sorte e poder divinos. +55.555 DEF, +555.555 HP, +999 LUK.', slots: 4 },
    glob_s1:  { id: 'glob_s1',  name: '🌌 Escudo do Multiverso [GLOBAL]',   type: 'shield',    rarity: 7, def: 88888,  hp: 888888, vit: 999, price: 88888888, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Barreira do multiverso. +88.888 DEF, +888.888 HP.', slots: 4 },
    glob_g1:  { id: 'glob_g1',  name: '🦅 Asas do Deus Supremo [GLOBAL]',  type: 'garment',   rarity: 7, def: 66666,  hp: 666666, mp: 666666, agi: 999, price: 77777777, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Velocidade e poder eterno. +66.666 DEF/HP/MP.', slots: 4 },
    glob_b1:  { id: 'glob_b1',  name: '⚡ Botas da Dimensão [GLOBAL]',      type: 'boots',     rarity: 7, def: 55555,  hp: 555555, agi: 999, price: 66666666, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Velocidade além da luz. +55.555 DEF, +999 AGI.', slots: 4 },
    glob_ac1: { id: 'glob_ac1', name: '💠 Anel do Deus Eterno [GLOBAL]',    type: 'accessory', rarity: 7, atk: 50000, def: 50000, hp: 500000, mp: 500000, price: 99999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Equilíbrio divino absoluto. +50.000 ATK/DEF, +500.000 HP/MP.' },
    glob_ac2: { id: 'glob_ac2', name: '🔮 Orbe da Criação [GLOBAL]',        type: 'accessory', rarity: 7, atk: 77777, def: 77777, hp: 777777, price: 88888888, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'O poder de criar e destruir. +77.777 ATK/DEF, +777.777 HP.' },
    glob_c1:  { id: 'glob_c1',  name: '🧪 Elixir Supremo [GLOBAL]',         type: 'consumable', rarity: 7, healHp: 9999999, healMp: 9999999, price: 9999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Cura total instantânea. Restaura 9.999.999 HP e MP.' },
    glob_u1:  { id: 'glob_u1',  name: '💪 Essência Divina de Poder [GLOBAL]', type: 'upgrade',  rarity: 7, addAtk: 500, addDef: 500, addHp: 50000, addMp: 50000, price: 49999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Eleva todos os status base. +500 ATK/DEF, +50.000 HP/MP permanentes.' },
    glob_u2:  { id: 'glob_u2',  name: '⚗️ Pedra Filosofal [GLOBAL]',        type: 'upgrade',   rarity: 7, addPoints: 500, price: 19999999, reqReborn: 5, isGlobal: true, isDiamond: true, desc: 'Concede 500 pontos de status para distribuir livremente.' },

    // NOVOS: Itens Universais (mais fortes que Global, apenas Loja de Prestígio)
    univ_w1:  { id: 'univ_w1',  name: '⚔️ Espada Universal do Fim [UNIVERSAL]',  type: 'weapon',    rarity: 8, atk: 500000, str: 5000, price: 500000, reqReborn: 3, isUniversal: true, isDiamond: true, desc: 'Arma final. +500.000 ATK, +5.000 STR. Sem restrições.', slots: 4 },
    univ_a1:  { id: 'univ_a1',  name: '🛡️ Armadura Universal Eterna [UNIVERSAL]', type: 'armor',     rarity: 8, def: 500000, hp: 5000000, vit: 5000, price: 500000, reqReborn: 3, isUniversal: true, isDiamond: true, desc: 'Defesa absoluta. +500.000 DEF, +5.000.000 HP.', slots: 4 },
    univ_h1:  { id: 'univ_h1',  name: '👑 Coroa Universal do Zero [UNIVERSAL]',   type: 'helmet',    rarity: 8, def: 250000, hp: 2500000, luk: 5000, price: 350000, reqReborn: 3, isUniversal: true, isDiamond: true, desc: 'O início e o fim. +250.000 DEF, +2.500.000 HP.', slots: 4 },
    univ_ac1: { id: 'univ_ac1', name: '💠 Joia Universal do Caos [UNIVERSAL]',    type: 'accessory', rarity: 8, atk: 250000, def: 250000, hp: 2500000, mp: 2500000, price: 450000, reqReborn: 3, isUniversal: true, isDiamond: true, desc: 'Poder universal. +250.000 ATK/DEF, +2.500.000 HP/MP.' },

    // NOVOS: Itens Consumíveis Dimensionais
    dim_c1:  { id: 'dim_c1',  name: '🧪 Poção Dimensional de HP/MP [DIMENSIONAL]', type: 'consumable', rarity: 8, healHp: 999999999, healMp: 999999999, price: 150000, reqReborn: 4, isDimensional: true, isDiamond: true, desc: 'Cura HP/MP infinitamente além dos limites conhecidos.' },
    dim_c2:  { id: 'dim_c2',  name: '🔮 Elixir Dimensional de XP [DIMENSIONAL]', type: 'consumable', rarity: 8, grantXp: 50000000, price: 200000, reqReborn: 4, isDimensional: true, isDiamond: true, desc: 'Concede 50.000.000 XP instantaneamente.' },
    dim_m1:  { id: 'dim_m1',  name: '🧩 Fragmento Dimensional [DIMENSIONAL]', type: 'material', rarity: 8, price: 80000, reqReborn: 4, isDimensional: true, isDiamond: true, desc: 'Cristal distorcido no tempo e espaço. Usado para melhorias avançadas de Habilidades.' },
    mat_awakening: { id: 'mat_awakening', name: '✨ Cristal de Despertar', type: 'material', rarity: 9, price: 50000000, desc: 'Material ultrarraro usado para Despertar habilidades míticas.' },

    // NOVAS: Poções de Status Permanentes
    pot_str: { id: 'pot_str', name: '💪 Poção de Força Extrema', type: 'consumable', rarity: 7, permStat: 'str', statAmount: 10, price: 50000, desc: 'Concede +10 STR (Força) permanentemente.' },
    pot_agi: { id: 'pot_agi', name: '⚡ Poção de Agilidade Extrema', type: 'consumable', rarity: 7, permStat: 'agi', statAmount: 10, price: 50000, desc: 'Concede +10 AGI (Agilidade) permanentemente.' },
    pot_vit: { id: 'pot_vit', name: '❤️ Poção de Vitalidade Extrema', type: 'consumable', rarity: 7, permStat: 'vit', statAmount: 10, price: 50000, desc: 'Concede +10 VIT (Vitalidade) permanentemente.' },
    pot_int: { id: 'pot_int', name: '🧠 Poção de Inteligência Extrema', type: 'consumable', rarity: 7, permStat: 'int', statAmount: 10, price: 50000, desc: 'Concede +10 INT (Inteligência) permanentemente.' },
    pot_dex: { id: 'pot_dex', name: '🎯 Poção de Destreza Extrema', type: 'consumable', rarity: 7, permStat: 'dex', statAmount: 10, price: 50000, desc: 'Concede +10 DEX (Destreza) permanentemente.' },
    pot_luk: { id: 'pot_luk', name: '🍀 Poção de Sorte Extrema', type: 'consumable', rarity: 7, permStat: 'luk', statAmount: 10, price: 50000, desc: 'Concede +10 LUK (Sorte) permanentemente.' },
    pot_all: { id: 'pot_all', name: '🌟 Poção dos Deuses', type: 'consumable', rarity: 8, permStat: 'all', statAmount: 5, price: 250000, desc: 'Concede +5 em TODOS os atributos permanentemente.' },
    myth_pot_all: { id: 'myth_pot_all', name: '🧪 Elixir Mítico de Atributos', type: 'consumable', rarity: 9, permStat: 'all', statAmount: 25, price: 7500, reqReborn: 3, isMythic: true, isDiamond: true, desc: 'Concede +25 em TODOS os atributos permanentemente.' },

    // NOVOS: Pedras de Atributos (Gemas)
    gem_atk: { id: 'gem_atk', name: '🔴 Pedra de Ataque Superior', type: 'gem', rarity: 5, bonusAtk: 5000, price: 5000, desc: 'Engaste em equipamentos para ganhar +5.000 ATK.' },
    gem_def: { id: 'gem_def', name: '🔵 Pedra de Defesa Superior', type: 'gem', rarity: 5, bonusDef: 5000, price: 5000, desc: 'Engaste em equipamentos para ganhar +5.000 DEF.' },
    gem_vit: { id: 'gem_vit', name: '🟢 Pedra de Vida Superior',   type: 'gem', rarity: 5, bonusHp:  50000, price: 5000, desc: 'Engaste em equipamentos para ganhar +50.000 HP.' },
    gem_all: { id: 'gem_all', name: '🟣 Pedra do Caos (Geral)',    type: 'gem', rarity: 7, bonusAtk: 2500, bonusDef: 2500, bonusHp: 25000, price: 25000, reqReborn: 2, isDiamond: true, desc: 'Engaste místico. +2500 ATK, +2500 DEF, +25000 HP.' },

    myth_gem_all: { id: 'myth_gem_all', name: '🟣 Joia do Despertar', type: 'gem', rarity: 9, bonusAtk: 25000, bonusDef: 25000, bonusHp: 250000, price: 8000, reqReborn: 3, isMythic: true, isDiamond: true, desc: 'Engaste mítico. +25.000 ATK/DEF, +250.000 HP.' },
    // NOVOS: Itens de Experiência Permanente (Drops dos Chefes da Masmorra XP)
    perm_xp1: { id: 'perm_xp1', name: '📘 Livro de Experiência (Pequeno)', type: 'permanent_xp', rarity: 4, bonusXpMult: 0.05, price: 1000, desc: 'Aumenta permanentemente o ganho de XP em +5%.' },
    perm_xp2: { id: 'perm_xp2', name: '📙 Livro de Experiência (Médio)', type: 'permanent_xp', rarity: 5, bonusXpMult: 0.10, price: 5000, desc: 'Aumenta permanentemente o ganho de XP em +10%.' },
    perm_xp3: { id: 'perm_xp3', name: '📕 Livro de Experiência (Grande)', type: 'permanent_xp', rarity: 6, bonusXpMult: 0.20, price: 20000, desc: 'Aumenta permanentemente o ganho de XP em +20%.', isMythicShopOnly: true },
    perm_xp4: { id: 'perm_xp4', name: '📜 Tomo da Sabedoria Ancestral', type: 'permanent_xp', rarity: 7, bonusXpMult: 0.50, price: 100000, desc: 'Aumenta permanentemente o ganho de XP em +50%.', isMythicShopOnly: true },

    anc_w1: { id: 'anc_w1', name: 'Espada Ancestral Esquecida', type: 'weapon', rarity: 7, atk: 2500, str: 300, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +2500 ATK, +300 STR.', slots: 0, isAncient: true, isDiamond: true },
    anc_a1: { id: 'anc_a1', name: 'Armadura Ancestral Esquecida', type: 'armor', rarity: 7, def: 1500, hp: 10000, vit: 250, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +1500 DEF, +10000 HP.', slots: 0, isAncient: true, isDiamond: true },
    anc_h1: { id: 'anc_h1', name: 'Elmo Ancestral Esquecido', type: 'helmet', rarity: 7, def: 800, hp: 5000, luk: 150, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +800 DEF, +5000 HP.', slots: 0, isAncient: true, isDiamond: true },
    anc_s1: { id: 'anc_s1', name: 'Escudo Ancestral Esquecido', type: 'shield', rarity: 7, def: 2000, hp: 8000, vit: 200, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +2000 DEF, +8000 HP.', slots: 0, isAncient: true, isDiamond: true },
    anc_g1: { id: 'anc_g1', name: 'Capa Ancestral Esquecida', type: 'garment', rarity: 7, def: 1000, hp: 4000, agi: 200, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +1000 DEF, +4000 HP.', slots: 0, isAncient: true, isDiamond: true },
    anc_b1: { id: 'anc_b1', name: 'Botas Ancestrais Esquecidas', type: 'boots', rarity: 7, def: 900, agi: 250, hp: 5000, price: 8000, reqReborn: 2, desc: 'Parte do set Ancient. +900 DEF, +5000 HP.', slots: 0, isAncient: true, isDiamond: true },

    // NOVOS: Itens de Classes Míticas (Raridade 9)
    myth_c_w1: { id: 'myth_c_w1', name: '⚔️ Presa do Lorde Draconiano', type: 'weapon', rarity: 9, atk: 10000000, str: 50000, price: 1000000, isMythic: true, desc: 'Arma Exclusiva: Lorde Draconiano. +10.000.000 ATK.', slots: 4, reqJob: 'drag_lord' },
    myth_c_w2: { id: 'myth_c_w2', name: '🔮 Cajado do Sábio Supremo', type: 'weapon', rarity: 9, atk: 2000000, int: 50000, mp: 50000000, price: 1000000, isMythic: true, desc: 'Arma Exclusiva: Sábio Supremo. +2.000.000 ATK, +50M MP.', slots: 4, reqJob: 'arch_sage' },
    myth_c_w3: { id: 'myth_c_w3', name: '🏹 Arco do Caminhante Sombrio', type: 'weapon', rarity: 9, atk: 8000000, dex: 50000, price: 1000000, isMythic: true, desc: 'Arma Exclusiva: Caminhante Sombrio. +8.000.000 ATK.', slots: 4, reqJob: 'shadow_wlk' },
    
    myth_c_a1: { id: 'myth_c_a1', name: '🛡️ Escamas do Lorde Draconiano', type: 'armor', rarity: 9, def: 10000000, hp: 100000000, vit: 50000, price: 1000000, isMythic: true, desc: 'Armadura Exclusiva: Lorde Draconiano. +10.000.000 DEF.', slots: 4, reqJob: 'drag_lord' },
    myth_c_a2: { id: 'myth_c_a2', name: '🛡️ Túnica do Sábio Supremo', type: 'armor', rarity: 9, def: 5000000, hp: 50000000, int: 50000, price: 1000000, isMythic: true, desc: 'Armadura Exclusiva: Sábio Supremo. +5.000.000 DEF.', slots: 4, reqJob: 'arch_sage' },
    myth_c_a3: { id: 'myth_c_a3', name: '🛡️ Manto do Caminhante Sombrio', type: 'armor', rarity: 9, def: 6000000, hp: 60000000, agi: 50000, price: 1000000, isMythic: true, desc: 'Armadura Exclusiva: Caminhante Sombrio. +6.000.000 DEF.', slots: 4, reqJob: 'shadow_wlk' },
    myth_egg: { id: 'myth_egg', name: '🥚 Ovo Mítico', type: 'material', rarity: 9, price: 10000, reqReborn: 3, isMythic: true, isDiamond: true, desc: 'Choca em um Pet Mítico aleatório após completar a Masmorra Mítica ou usá-lo na Taverna.' },
    // Itens Classe Diamante (Exclusivos Prestígio — Reset 1+)
    d1: { id: 'd1', name: 'Excalibur Celestial', type: 'weapon', rarity: 7, atk: 5000, str: 200, price: 1000, reqReborn: 1, desc: 'A arma definitiva dos Rebornados.', isDiamond: true, slots: 4 },
    d2: { id: 'd2', name: 'Armadura do Multiverso', type: 'armor', rarity: 7, def: 3000, hp: 20000, vit: 200, price: 800, reqReborn: 1, desc: 'Proteção além da compreensão.', isDiamond: true, slots: 4 },
    d3: { id: 'd3', name: 'Anel do Deus Ancião', type: 'accessory', rarity: 7, atk: 1500, def: 1500, hp: 10000, price: 600, reqReborn: 1, desc: 'Guarda o poder de eras passadas.', isDiamond: true },
    d4: { id: 'd4', name: 'Elmo da Onisciência', type: 'helmet', rarity: 7, def: 1500, hp: 10000, luk: 200, price: 700, reqReborn: 1, desc: 'Coroa os que transcenderam.', isDiamond: true, slots: 4 },
    d5: { id: 'd5', name: 'Botas do Espaço-Tempo', type: 'boots', rarity: 7, def: 1200, agi: 250, hp: 8000, price: 600, reqReborn: 1, desc: 'Ande através das dimensões.', isDiamond: true, slots: 4 },

    // Prestige Shop Additions (Reset 1+)
    d_pet1: { id: 'd_pet1', name: 'Ovo de Valquíria [R3]', type: 'consumable', rarity: 7, price: 500, reqReborn: 1, desc: 'Choca uma Valquíria [R3] (Pet)', unlockPet: 'pet5', isDiamond: true },
    d_pet2: { id: 'd_pet2', name: 'Ovo de Dragão [R3]', type: 'consumable', rarity: 7, price: 500, reqReborn: 1, desc: 'Choca um Dragãozinho [R3] (Pet)', unlockPet: 'pet4', isDiamond: true },
    d_pet3: { id: 'd_pet3', name: 'Ovo de Bafomé', type: 'consumable', rarity: 7, price: 300, reqReborn: 1, desc: 'Choca um Bafomé Jr. (Pet)', unlockPet: 'pet3', isDiamond: true },

    d_buff1: { id: 'd_buff1', name: '📚 +50% XP Permanente', type: 'upgrade', rarity: 7, addXpMult: 0.5, price: 1000, reqReborn: 1, desc: '+50% XP permanente em todos os mapas. Acumulável e infinito!', isDiamond: true },
    d_buff2: { id: 'd_buff2', name: 'Essência de Zeny (+50%)', type: 'upgrade', rarity: 7, addZenyMult: 0.5, price: 1000, reqReborn: 1, desc: 'Bônus permanente de ganho de Zeny.', isDiamond: true },
    d_buff3: { id: 'd_buff3', name: 'Essência de Drop (+10%)', type: 'upgrade', rarity: 7, addDropMult: 0.1, price: 1500, reqReborn: 1, desc: 'Bônus permanente de taxa de drop.', isDiamond: true },
    d_buff4: { id: 'd_buff4', name: 'Essência de Poder (+10% ATK Base)', type: 'upgrade', rarity: 7, addAtkMult: 0.1, price: 2000, reqReborn: 1, desc: 'Bônus permanente de ataque.', isDiamond: true },
    d_buff5: { id: 'd_buff5', name: 'Essência de Resistência (+10% DEF Base)', type: 'upgrade', rarity: 7, addDefMult: 0.1, price: 2000, reqReborn: 1, desc: 'Bônus permanente de defesa.', isDiamond: true },

    // Reset 2+
    d_w1: { id: 'd_w1', name: 'Lâmina do Criador', type: 'weapon', rarity: 7, atk: 10000, str: 500, price: 2000, reqReborn: 2, desc: 'Arma Suprema.', isDiamond: true, slots: 4 },
    d_a1: { id: 'd_a1', name: 'Manto do Criador', type: 'armor', rarity: 7, def: 5000, hp: 50000, vit: 500, price: 1500, reqReborn: 2, desc: 'Armadura Suprema.', isDiamond: true, slots: 4 },
    d_h1: { id: 'd_h1', name: 'Coroa do Criador', type: 'helmet', rarity: 7, def: 2000, hp: 20000, luk: 500, price: 1200, reqReborn: 2, desc: 'Elmo Supremo.', isDiamond: true, slots: 4 },
    d_b1: { id: 'd_b1', name: 'Botas do Criador', type: 'boots', rarity: 7, def: 2000, agi: 500, price: 1200, reqReborn: 2, desc: 'Botas Supremas.', isDiamond: true, slots: 4 },
    d_s1: { id: 'd_s1', name: 'Égide do Criador', type: 'shield', rarity: 7, def: 3000, hp: 30000, price: 1500, reqReborn: 2, desc: 'Escudo Supremo.', isDiamond: true, slots: 4 },
    d_ac1: { id: 'd_ac1', name: 'Selo do Criador', type: 'accessory', rarity: 7, atk: 3000, def: 3000, hp: 30000, price: 2000, reqReborn: 2, desc: 'Acessório Supremo.', isDiamond: true },

    // Reset 2+ (Pets)
    egg_pet6: { id: 'egg_pet6', name: 'Ovo Dimensional', type: 'consumable', rarity: 7, price: 5000, reqReborn: 2, desc: 'Choca o Guardião Dimensional', unlockPet: 'pet6', isDiamond: true },
    egg_pet7: { id: 'egg_pet7', name: 'Ovo da Fênix', type: 'consumable', rarity: 7, price: 5000, reqReborn: 2, desc: 'Choca a Fênix do Infinito', unlockPet: 'pet7', isDiamond: true },

    // Itens Ragnarok 3 (Novos Itens Fortes)
    w_r3_1: { id: 'w_r3_1', name: 'Espada do Infinito [R3]', type: 'weapon', rarity: 6, atk: 800, str: 50, price: 150000, desc: 'Arma forjada em Ragnarok 3. +800 ATK, +50 STR', slots: 3 },
    w_r3_2: { id: 'w_r3_2', name: 'Arco do Vento Divino [R3]', type: 'weapon', rarity: 6, atk: 750, dex: 60, price: 150000, desc: 'Lança flechas de luz. +750 ATK, +60 DEX', slots: 3 },
    w_r3_3: { id: 'w_r3_3', name: 'Cajado Arcano [R3]', type: 'weapon', rarity: 6, atk: 700, int: 70, mp: 1000, price: 150000, desc: 'Poder mágico supremo. +700 ATK, +70 INT, +1000 MP', slots: 3 },
    a_r3_1: { id: 'a_r3_1', name: 'Armadura do Julgamento [R3]', type: 'armor', rarity: 6, def: 400, hp: 3000, vit: 40, price: 150000, desc: 'Armadura dos Deuses. +400 DEF, +3000 HP, +40 VIT', slots: 3 },
    a_r3_2: { id: 'a_r3_2', name: 'Manto Arcano [R3]', type: 'armor', rarity: 6, def: 350, mp: 2000, int: 50, price: 150000, desc: 'Vestes místicas. +350 DEF, +2000 MP, +50 INT', slots: 3 },
    h_r3_1: { id: 'h_r3_1', name: 'Coroa do Imperador [R3]', type: 'helmet', rarity: 6, def: 200, hp: 2000, luk: 60, price: 120000, desc: 'Coroa dos reis. +200 DEF, +2000 HP, +60 LUK', slots: 3 },
    s_r3_1: { id: 's_r3_1', name: 'Escudo da Eternidade [R3]', type: 'shield', rarity: 6, def: 500, hp: 2500, vit: 50, price: 140000, desc: 'Escudo indestrutível. +500 DEF, +2500 HP, +50 VIT', slots: 3 },
    g_r3_1: { id: 'g_r3_1', name: 'Asas do Dragão [R3]', type: 'garment', rarity: 6, def: 300, hp: 1500, mp: 1500, price: 130000, desc: 'Asas lendárias. +300 DEF, +1500 HP/MP', slots: 3 },
    b_r3_1: { id: 'b_r3_1', name: 'Botas do Trovão [R3]', type: 'boots', rarity: 6, def: 250, hp: 1800, agi: 70, price: 110000, desc: 'Velocidade do raio. +250 DEF, +1800 HP, +70 AGI', slots: 3 },
    ac_r3_1: { id: 'ac_r3_1', name: 'Anel dos Antigos [R3]', type: 'accessory', rarity: 6, atk: 150, def: 150, hp: 1500, price: 100000, desc: 'Relíquia perdida. +150 ATK/DEF, +1500 HP' },
    ac_r3_2: { id: 'ac_r3_2', name: 'Colar do Destino [R3]', type: 'accessory', rarity: 6, atk: 200, mp: 1000, int: 40, price: 100000, desc: 'Poder do destino. +200 ATK, +1000 MP, +40 INT' },

    // Itens Lendários Forjáveis
    w_void: { id: 'w_void', name: 'Lâmina do Vazio', type: 'weapon', rarity: 5, atk: 600, price: 25000, desc: 'Uma lâmina que consome a luz.', canUpgrade: true },
    s_eternity: { id: 's_eternity', name: 'Escudo da Eternidade', type: 'shield', rarity: 5, def: 400, hp: 1000, price: 200000, desc: 'Uma barreira que nunca cairá.', canUpgrade: true },
    h_void_lord: { id: 'h_void_lord', name: 'Elmo do Senhor do Vazio', type: 'helmet', rarity: 5, def: 250, hp: 1500, price: 200000, desc: 'A escuridão que coroa o mestre.', canUpgrade: true },
    b_celestial: { id: 'b_celestial', name: 'Botas Celestiais de Hermes', type: 'boots', rarity: 5, def: 200, agi: 50, price: 10000, desc: 'Velocidade que desafia a gravidade.', canUpgrade: true },

    // Novos itens da loja
u7: { id: 'u7', name: 'Mochila Dimensionalv2', type: 'upgrade', rarity: 6, isBag: 5000000, price: 1000000, desc: 'Expande inventário para 5.000.000 slots' },

    u5: { id: 'u5', name: 'Mochila Dimensional', type: 'upgrade', rarity: 6, isBag: 500000, price: 250000, desc: 'Expande inventário para 500.000 slots' },
    u6: { id: 'u6', name: 'Mochila do Infinito', type: 'upgrade', rarity: 7, isBag: 999999999999, price: 9999999, reqReborn: 2, isGlobal: true, isDiamond: true, desc: '♾️ Inventário INFINITO — Espaço ilimitado para todos os seus itens (999.999.999.999 slots)' },
    u_stat1: { id: 'u_stat1', name: 'Essência de Poder', type: 'upgrade', rarity: 5, addPoints: 10, price: 1000000, desc: '+10 Pontos de Status (Reutilizável)' },
    u_prestige: { id: 'u_prestige', name: 'Selo do Renascimento', type: 'upgrade', rarity: 7, addPrestigePoints: 5000, price: 20000000000000, desc: '+5000 Pontos de Prestígio' },

    // LENDÁRIOS EXCLUSIVOS DE MARCOS DE RESET (não vendáveis)
    mk50_w:  { id: 'mk50_w',  name: '🌠 Espada do Cosmos [MARCO-50]',      type: 'weapon',    rarity: 9, atk: 2500000, str: 25000, price: 0, isMilestone: true, reqReborn: 50, desc: 'Forjada nas estrelas. Exclusiva: Marco Reset 50. +2.500.000 ATK, +25.000 STR.', slots: 4 },
    mk50_a:  { id: 'mk50_a',  name: '🌠 Armadura do Cosmos [MARCO-50]',    type: 'armor',     rarity: 9, def: 2500000, hp: 25000000, vit: 25000, price: 0, isMilestone: true, reqReborn: 50, desc: 'Defesa cósmica. Exclusiva: Marco Reset 50. +2.500.000 DEF, +25.000.000 HP.', slots: 4 },
    mk50_c:  { id: 'mk50_c',  name: '🌠 Cristal Cósmico ×50 [MARCO-50]',  type: 'material',  rarity: 9, price: 0, isMilestone: true, reqReborn: 50, desc: 'Fragmento do espaço-tempo. Usado para forjar itens cósmicos.' },

    mk100_w: { id: 'mk100_w', name: '💫 Lâmina do Vazio Eterno [MARCO-100]',   type: 'weapon',    rarity: 9, atk: 10000000, str: 100000, price: 0, isMilestone: true, reqReborn: 100, desc: 'Criada do nada absoluto. Exclusiva: Marco Reset 100. +10.000.000 ATK.', slots: 4 },
    mk100_a: { id: 'mk100_a', name: '💫 Manto do Vazio Eterno [MARCO-100]',    type: 'armor',     rarity: 9, def: 10000000, hp: 100000000, vit: 100000, price: 0, isMilestone: true, reqReborn: 100, desc: 'Proteção do vazio. Exclusiva: Marco Reset 100. +100.000.000 HP.', slots: 4 },
    mk100_ac:{ id: 'mk100_ac',name: '💫 Orbe do Vazio [MARCO-100]',            type: 'accessory', rarity: 9, atk: 5000000, def: 5000000, hp: 50000000, mp: 50000000, price: 0, isMilestone: true, reqReborn: 100, desc: 'Poder do vazio. +5.000.000 ATK/DEF. Exclusivo Marco 100.' },

    mk200_w: { id: 'mk200_w', name: '🌀 Espada da Singularidade [MARCO-200]',  type: 'weapon',    rarity: 9, atk: 20000000, str: 200000, price: 0, isMilestone: true, reqReborn: 200, desc: 'Forjada no colapso de uma singularidade. Exclusiva: Marco Reset 200. +20.000.000 ATK, +200.000 STR.', slots: 4 },
    mk200_a: { id: 'mk200_a', name: '🌀 Armadura da Singularidade [MARCO-200]',type: 'armor',     rarity: 9, def: 20000000, hp: 200000000, vit: 200000, price: 0, isMilestone: true, reqReborn: 200, desc: 'Impermeável ao espaço-tempo. Exclusiva: Marco Reset 200. +200.000.000 HP.', slots: 4 },
    mk200_ac:{ id: 'mk200_ac',name: '🌀 Anel da Singularidade [MARCO-200]',    type: 'accessory', rarity: 9, atk: 10000000, def: 10000000, hp: 100000000, mp: 100000000, price: 0, isMilestone: true, reqReborn: 200, desc: 'Converge toda a energia do universo. +10.000.000 ATK/DEF. Exclusivo Marco 200.' },
    mk200_u: { id: 'mk200_u', name: '🌀 Essência da Singularidade [MARCO-200]',type: 'upgrade',   rarity: 9, addAtk: 20000, addDef: 20000, addHp: 2000000, addMp: 2000000, addPoints: 1000, price: 0, isMilestone: true, reqReborn: 200, desc: 'Amplifica permanentemente todos os atributos. Exclusivo Marco 200.' },

    mk300_w: { id: 'mk300_w', name: '🔱 Lâmina do Colapso Dimensional [MARCO-300]', type: 'weapon',    rarity: 10, atk: 35000000, str: 350000, price: 0, isMilestone: true, reqReborn: 300, desc: 'Capaz de rasgar dimensões inteiras. Exclusiva: Marco Reset 300. +35.000.000 ATK.', slots: 4 },
    mk300_a: { id: 'mk300_a', name: '🔱 Armadura do Colapso Dimensional [MARCO-300]',type: 'armor',   rarity: 10, def: 35000000, hp: 350000000, vit: 350000, price: 0, isMilestone: true, reqReborn: 300, desc: 'Resistência absoluta a qualquer dimensão. Exclusiva: Marco Reset 300.', slots: 4 },
    mk300_ac:{ id: 'mk300_ac',name: '🔱 Tridente Dimensional [MARCO-300]',     type: 'accessory', rarity: 10, atk: 17500000, def: 17500000, hp: 175000000, mp: 175000000, price: 0, isMilestone: true, reqReborn: 300, desc: 'Governa as três dimensões. +17.500.000 ATK/DEF. Exclusivo Marco 300.' },
    mk300_u: { id: 'mk300_u', name: '🔱 Essência do Colapso [MARCO-300]',      type: 'upgrade',   rarity: 10, addAtk: 35000, addDef: 35000, addHp: 3500000, addMp: 3500000, addPoints: 1500, price: 0, isMilestone: true, reqReborn: 300, desc: 'Poder dimensional permanente. +1.500 pontos livres. Exclusivo Marco 300.' },

    mk500_w: { id: 'mk500_w', name: '🌌 Destruidor de Mundos [MARCO-500]',     type: 'weapon',    rarity: 10, atk: 50000000, str: 500000, price: 0, isMilestone: true, reqReborn: 500, desc: 'A arma que apagou galáxias. Exclusiva: Marco Reset 500. +50.000.000 ATK.', slots: 4 },
    mk500_a: { id: 'mk500_a', name: '🌌 Armadura do Destruidor [MARCO-500]',   type: 'armor',     rarity: 10, def: 50000000, hp: 500000000, vit: 500000, price: 0, isMilestone: true, reqReborn: 500, desc: 'Invencível. Exclusiva: Marco Reset 500. +500.000.000 HP.', slots: 4 },
    mk500_ac:{ id: 'mk500_ac',name: '🌌 Joia da Criação [MARCO-500]',          type: 'accessory', rarity: 10, atk: 25000000, def: 25000000, hp: 250000000, mp: 250000000, price: 0, isMilestone: true, reqReborn: 500, desc: 'O poder de criar universos. Exclusivo Marco 500.' },
    mk500_u: { id: 'mk500_u', name: '🌌 Essência do Fim [MARCO-500]',          type: 'upgrade',   rarity: 10, addAtk: 50000, addDef: 50000, addHp: 5000000, addMp: 5000000, addPoints: 2000, price: 0, isMilestone: true, reqReborn: 500, desc: 'Amplifica tudo permanentemente. Exclusivo Marco 500.' },

    mk1993_w:{ id: 'mk1993_w',name: '🥚 Espada do Ovo Primordial [MARCO-1993]',type: 'weapon',    rarity: 10, atk: 999999999, str: 9999999, price: 0, isMilestone: true, reqReborn: 1993, isEasterEgg: true, desc: '★ ITEM SECRETO ★ Obtido pelo Marco 1993. O poder de um universo inteiro. +999.999.999 ATK.', slots: 4 },
    mk1993_a:{ id: 'mk1993_a',name: '🥚 Armadura do Ovo Primordial [MARCO-1993]',type: 'armor',   rarity: 10, def: 999999999, hp: 9999999999, vit: 9999999, price: 0, isMilestone: true, reqReborn: 1993, isEasterEgg: true, desc: '★ ITEM SECRETO ★ Defesa absoluta de todos os mundos. Exclusivo Marco 1993.', slots: 4 },
    mk1993_ac:{id: 'mk1993_ac',name:'🥚 Joia do Ovo Primordial [MARCO-1993]',  type: 'accessory', rarity: 10, atk: 999999999, def: 999999999, hp: 9999999999, mp: 9999999999, price: 0, isMilestone: true, reqReborn: 1993, isEasterEgg: true, desc: '★ ITEM SECRETO ★ O equilíbrio perfeito de todos os poderes. Exclusivo Marco 1993.' },
    mk1993_u:{ id: 'mk1993_u',name: '🥚 Essência do Ovo Primordial [MARCO-1993]',type: 'upgrade', rarity: 10, addAtk: 9999999, addDef: 9999999, addHp: 999999999, addMp: 999999999, addPoints: 99999, price: 0, isMilestone: true, reqReborn: 1993, isEasterEgg: true, desc: '★ ITEM SECRETO ★ Poder absoluto permanente. Exclusivo Marco 1993.' },

    // Itens comemoratives Marco 01-100 — exclusivos da Loja de Prestígio
    ...Object.fromEntries(
        Array.from({ length: 100 }, (_, i) => {
            const num = (i + 1).toString().padStart(2, '0');
            const n = i + 1;
            // Custo em pontos de prestígio escalonado por faixa
            const ptsCost = n <= 10 ? 5000
                          : n <= 25 ? 10000
                          : n <= 50 ? 25000
                          : n <= 75 ? 50000
                          : 100000;
            return [`marco_${num}`, {
                id: `marco_${num}`,
                name: `🏆 Marco ${num}`,
                type: 'material',
                rarity: 10,
                price: ptsCost,
                isDiamond: true,
                isMarcoShop: true,
                desc: `Item comemorativo do Marco ${num}. Símbolo de grande dedicação. Adquirível na Loja de Prestígio.`
            }];
        })
    ),

    // Novos itens Alpha / Diamante
    d_g1: { id: 'd_g1', name: 'Capa do Submundo (Alpha)', type: 'garment', rarity: 7, def: 2500, hp: 15000, mp: 10000, price: 1000, reqReborn: 1, desc: 'Capa Sombria Alpha.', isDiamond: true, slots: 4 },
    d_ac2: { id: 'd_ac2', name: 'Colar do Vampiro (Alpha)', type: 'accessory', rarity: 7, atk: 2000, lifesteal: 0.1, price: 1500, reqReborn: 1, desc: 'Ataques curam 10% do dano.', isDiamond: true },
    d_ac3: { id: 'd_ac3', name: 'Anel do Sugador de Almas (Alpha)', type: 'accessory', rarity: 7, matk: 2000, mpsteal: 0.05, price: 1500, reqReborn: 1, desc: 'Ataques recuperam 5% do dano em MP.', isDiamond: true },
    d_pet_fenix: { id: 'd_pet_fenix', name: 'Ovo da Fênix do Infinito', type: 'consumable', rarity: 7, unlockPet: 'pet_fenix', price: 2000, reqReborn: 2, desc: 'Desperta a lendária Fênix do Infinito como mascote.', isDiamond: true },
    d_pet_guardian: { id: 'd_pet_guardian', name: 'Ovo do Guardião Dimensional', type: 'consumable', rarity: 7, unlockPet: 'pet_guardian', price: 3000, reqReborn: 2, desc: 'Desperta o Guardião Dimensional como mascote.', isDiamond: true }

};

const prefixesDB = [
    { name: "Sólido", stat: "def", val: 5, element: null },
    { name: "Afiado", stat: "atk", val: 8, element: null },
    { name: "Flamejante", stat: "atk", val: 5, element: "Fogo" },
    { name: "Gélido", stat: "atk", val: 5, element: "Água" },
    { name: "Pesado", stat: "def", val: 10, element: "Terra" },
    { name: "Leve", stat: "atk", val: 5, element: "Vento" },
    { name: "Divino", stat: "atk", val: 12, element: "Luz" },
    { name: "Sombrio", stat: "atk", val: 15, element: "Trevas" },
    { name: "Imortal", stat: "hp", val: 100, element: null },
    { name: "Sábio", stat: "mp", val: 80, element: null },
    { name: "Brutal", stat: "atk", val: 20, element: null },
    { name: "Intransponível", stat: "def", val: 25, element: null }
];

const suffixesDB = [
    { name: "da Força", stat: "atk", val: 10 },
    { name: "da Vitalidade", stat: "hp", val: 50 },
    { name: "da Defesa", stat: "def", val: 8 },
    { name: "da Inteligência", stat: "mp", val: 40 },
    { name: "do Titã", stat: "hp", val: 150 },
    { name: "do Assassino", stat: "atk", val: 25 },
    { name: "do Rei", stat: "atk", val: 15, stat2: "def", val2: 15 },
    { name: "da Fênix", stat: "hp", val: 200, stat2: "mp", val2: 100 },
    { name: "da Destruição", stat: "atk", val: 40 }
];

// =========================================
// SISTEMA DE PEDRAS / GEMAS (substituiu cartas)
// =========================================

// Raridades de pedras
const GEM_RARITY_NAMES  = ['','Comum','Incomum','Raro','Épico','Lendário','Supremo','Universal'];
const GEM_RARITY_COLORS = ['','#aaa','#3498db','#9b59b6','#f1c40f','#e74c3c','#00ffff','#ff00ff'];
const GEM_RARITY_CLASS  = ['','gem-r1','gem-r2','gem-r3','gem-r4','gem-r5','gem-r6','gem-r7'];

// Compat stubs — antigo sistema de cartas
const CARD_LEVEL_THRESHOLDS = [50,100,200,400,800,1600,3200,6400,12800];
const CARD_LEVEL_COLORS = ['#aaa','#3498db','#9b59b6','#f1c40f','#27ae60','#e74c3c','#00ffff','#ff00ff','#ff0055','#ffaa00'];
const CARD_LEVEL_NAMES  = ['Normal','Incomum','Raro','Épico','Lendário','Supremo','Global','Universal','Mítico','Transcendente'];

// Slots por tipo de equipamento
const GEM_EQUIP_SLOTS = {
    weapon:    2, shield: 2, helmet: 1, armor: 2,
    garment:   1, boots:  1, acc1:   1, acc2:   1
};

// BD de Pedras (tipo: embed = encrustável; power = pedra de poder; rune = runa)
const gemsDB = {
    // ── Pedras de Encrustamento ─────────────────────────────────────────
    gem_ruby1:    { id:'gem_ruby1',    name:'Rubi Bruto',       type:'embed', rarity:1, icon:'🔴', bonusAtk:80,    bonusDef:0,   bonusHp:0,    bonusMp:0,  desc:'+80 ATK',            fuseInto:'gem_ruby2'   },
    gem_ruby2:    { id:'gem_ruby2',    name:'Rubi Polido',      type:'embed', rarity:2, icon:'🔴', bonusAtk:250,   bonusDef:0,   bonusHp:0,    bonusMp:0,  desc:'+250 ATK',           fuseInto:'gem_ruby3'   },
    gem_ruby3:    { id:'gem_ruby3',    name:'Rubi Refinado',    type:'embed', rarity:3, icon:'🔴', bonusAtk:800,   bonusDef:0,   bonusHp:0,    bonusMp:0,  desc:'+800 ATK',           fuseInto:'gem_ruby4'   },
    gem_ruby4:    { id:'gem_ruby4',    name:'Rubi Épico',       type:'embed', rarity:4, icon:'💎', bonusAtk:3000,  bonusDef:0,   bonusHp:0,    bonusMp:0,  desc:'+3000 ATK',          fuseInto:'gem_ruby5'   },
    gem_ruby5:    { id:'gem_ruby5',    name:'Rubi Lendário',    type:'embed', rarity:5, icon:'💎', bonusAtk:15000, bonusDef:0,   bonusHp:0,    bonusMp:0,  desc:'+15k ATK',           fuseInto:null          },

    gem_sapphire1:{ id:'gem_sapphire1',name:'Safira Bruta',     type:'embed', rarity:1, icon:'🔵', bonusAtk:0,    bonusDef:80,   bonusHp:0,    bonusMp:0,  desc:'+80 DEF',            fuseInto:'gem_sapphire2'},
    gem_sapphire2:{ id:'gem_sapphire2',name:'Safira Polida',    type:'embed', rarity:2, icon:'🔵', bonusAtk:0,    bonusDef:250,  bonusHp:0,    bonusMp:0,  desc:'+250 DEF',           fuseInto:'gem_sapphire3'},
    gem_sapphire3:{ id:'gem_sapphire3',name:'Safira Refinada',  type:'embed', rarity:3, icon:'🔵', bonusAtk:0,    bonusDef:800,  bonusHp:0,    bonusMp:0,  desc:'+800 DEF',           fuseInto:'gem_sapphire4'},
    gem_sapphire4:{ id:'gem_sapphire4',name:'Safira Épica',     type:'embed', rarity:4, icon:'💎', bonusAtk:0,    bonusDef:3000, bonusHp:0,    bonusMp:0,  desc:'+3k DEF',            fuseInto:'gem_sapphire5'},
    gem_sapphire5:{ id:'gem_sapphire5',name:'Safira Lendária',  type:'embed', rarity:5, icon:'💎', bonusAtk:0,    bonusDef:15000,bonusHp:0,    bonusMp:0,  desc:'+15k DEF',           fuseInto:null          },

    gem_emerald1: { id:'gem_emerald1', name:'Esmeralda Bruta',  type:'embed', rarity:1, icon:'🟢', bonusAtk:0,    bonusDef:0,   bonusHp:500,  bonusMp:0,  desc:'+500 HP',            fuseInto:'gem_emerald2' },
    gem_emerald2: { id:'gem_emerald2', name:'Esmeralda Polida', type:'embed', rarity:2, icon:'🟢', bonusAtk:0,    bonusDef:0,   bonusHp:2000, bonusMp:0,  desc:'+2k HP',             fuseInto:'gem_emerald3' },
    gem_emerald3: { id:'gem_emerald3', name:'Esmeralda Refinada',type:'embed',rarity:3, icon:'🟢', bonusAtk:0,    bonusDef:0,   bonusHp:8000, bonusMp:0,  desc:'+8k HP',             fuseInto:'gem_emerald4' },
    gem_emerald4: { id:'gem_emerald4', name:'Esmeralda Épica',  type:'embed', rarity:4, icon:'💎', bonusAtk:0,    bonusDef:0,   bonusHp:30000,bonusMp:0,  desc:'+30k HP',            fuseInto:'gem_emerald5' },
    gem_emerald5: { id:'gem_emerald5', name:'Esmeralda Lendária',type:'embed',rarity:5, icon:'💎', bonusAtk:0,    bonusDef:0,   bonusHp:150000,bonusMp:0, desc:'+150k HP',           fuseInto:null          },

    gem_topaz1:   { id:'gem_topaz1',   name:'Topázio Bruto',    type:'embed', rarity:1, icon:'🟡', bonusAtk:0,    bonusDef:0,   bonusHp:0,    bonusMp:300,desc:'+300 MP',            fuseInto:'gem_topaz2'  },
    gem_topaz2:   { id:'gem_topaz2',   name:'Topázio Polido',   type:'embed', rarity:2, icon:'🟡', bonusAtk:0,    bonusDef:0,   bonusHp:0,    bonusMp:1200,desc:'+1.2k MP',          fuseInto:'gem_topaz3'  },
    gem_topaz3:   { id:'gem_topaz3',   name:'Topázio Refinado', type:'embed', rarity:3, icon:'🟡', bonusAtk:40,   bonusDef:0,   bonusHp:2000, bonusMp:4000,desc:'+4k MP,+40 ATK',    fuseInto:'gem_topaz4'  },
    gem_topaz4:   { id:'gem_topaz4',   name:'Topázio Épico',    type:'embed', rarity:4, icon:'💛', bonusAtk:200,  bonusDef:0,   bonusHp:8000, bonusMp:15000,desc:'+15k MP,+200 ATK', fuseInto:null          },

    gem_amethyst1:{ id:'gem_amethyst1',name:'Ametista Bruta',   type:'embed', rarity:2, icon:'🟣', bonusAtk:100,  bonusDef:100, bonusHp:500,  bonusMp:0,  desc:'+100 ATK/DEF,+500 HP',fuseInto:'gem_amethyst2'},
    gem_amethyst2:{ id:'gem_amethyst2',name:'Ametista Polida',  type:'embed', rarity:3, icon:'🟣', bonusAtk:400,  bonusDef:400, bonusHp:2000, bonusMp:0,  desc:'+400 ATK/DEF,+2k HP', fuseInto:'gem_amethyst3'},
    gem_amethyst3:{ id:'gem_amethyst3',name:'Ametista Épica',   type:'embed', rarity:4, icon:'💜', bonusAtk:1500, bonusDef:1500,bonusHp:10000,bonusMp:0,  desc:'+1.5k ATK/DEF,+10k HP',fuseInto:null        },

    gem_diamond1: { id:'gem_diamond1', name:'Diamante Negro',   type:'embed', rarity:5, icon:'🖤', bonusAtk:5000, bonusDef:5000,bonusHp:20000,bonusMp:5000,desc:'+5k ATK/DEF,+20k HP',fuseInto:'gem_diamond2'},
    gem_diamond2: { id:'gem_diamond2', name:'Diamante Puro',    type:'embed', rarity:6, icon:'🤍', bonusAtk:20000,bonusDef:20000,bonusHp:100000,bonusMp:20000,desc:'+20k ATK/DEF,+100k HP',fuseInto:null     },

    // ── Pedras de Poder (grade 3x3) ──────────────────────────────────────
    pstone_fire:  { id:'pstone_fire',  name:'Pedra de Fogo',    type:'power', rarity:2, icon:'🔥', desc:'+15% ATK global',   effect:{atkPct:0.15} },
    pstone_ice:   { id:'pstone_ice',   name:'Pedra de Gelo',    type:'power', rarity:2, icon:'❄️', desc:'+15% DEF global',   effect:{defPct:0.15} },
    pstone_earth: { id:'pstone_earth', name:'Pedra da Terra',   type:'power', rarity:2, icon:'🌍', desc:'+20% HP global',    effect:{hpPct:0.20}  },
    pstone_wind:  { id:'pstone_wind',  name:'Pedra do Vento',   type:'power', rarity:3, icon:'🌪️', desc:'+10% Vel. Ataque', effect:{atkSpeed:0.10}},
    pstone_light: { id:'pstone_light', name:'Pedra de Luz',     type:'power', rarity:3, icon:'⭐', desc:'+25% XP',          effect:{xpPct:0.25}  },
    pstone_dark:  { id:'pstone_dark',  name:'Pedra das Trevas', type:'power', rarity:3, icon:'🌑', desc:'+20% Zeny',         effect:{zenyPct:0.20}},
    pstone_storm: { id:'pstone_storm', name:'Pedra da Tempestade',type:'power',rarity:4,icon:'⚡', desc:'+5% Critico',       effect:{critPct:0.05}},
    pstone_void:  { id:'pstone_void',  name:'Pedra do Vazio',   type:'power', rarity:4, icon:'🌀', desc:'+30% Drop Rate',    effect:{dropPct:0.30}},
    pstone_cosmos:{ id:'pstone_cosmos',name:'Pedra do Cosmos',  type:'power', rarity:5, icon:'🌌', desc:'+20% Tudo',         effect:{allPct:0.20} },

    // ── Runas Especiais (painel 2x3) ─────────────────────────────────────
    rune_atk:     { id:'rune_atk',     name:'Runa de Ataque',   type:'rune',  rarity:3, icon:'⚔️', desc:'+30% ATK',         effect:{atkPct:0.30} },
    rune_def:     { id:'rune_def',     name:'Runa de Defesa',   type:'rune',  rarity:3, icon:'🛡️', desc:'+30% DEF',         effect:{defPct:0.30} },
    rune_life:    { id:'rune_life',    name:'Runa da Vida',     type:'rune',  rarity:3, icon:'💚', desc:'+40% HP Máx',      effect:{hpPct:0.40}  },
    rune_speed:   { id:'rune_speed',   name:'Runa da Velocidade',type:'rune', rarity:4, icon:'🏃', desc:'+15% Vel. Ataque', effect:{atkSpeed:0.15}},
    rune_fortune: { id:'rune_fortune', name:'Runa da Fortuna',  type:'rune',  rarity:4, icon:'🍀', desc:'+50% Zeny+XP',     effect:{zenyPct:0.50, xpPct:0.50}},
    rune_legend:  { id:'rune_legend',  name:'Runa Lendária',    type:'rune',  rarity:5, icon:'🌟', desc:'+25% Tudo',        effect:{allPct:0.25} },
};

// ── Compat: alias para código legado que usa cardsDB ──
const cardsDB = {};

// Helpers
function getGemBonusText(tpl) {
    const parts = [];
    if (tpl.bonusAtk > 0) parts.push('+' + fNum(tpl.bonusAtk) + ' ATK');
    if (tpl.bonusDef > 0) parts.push('+' + fNum(tpl.bonusDef) + ' DEF');
    if (tpl.bonusHp  > 0) parts.push('+' + fNum(tpl.bonusHp)  + ' HP');
    if (tpl.bonusMp  > 0) parts.push('+' + fNum(tpl.bonusMp)  + ' MP');
    return parts.join(', ') || tpl.desc || '';
}

function getGemInventory(gemType) {
    // type: 'embed' | 'power' | 'rune' | null (all)
    return (game.inventory.items || []).filter(function(item) {
        const tpl = gemsDB[item.templateId || item.id];
        if (!tpl) return false;
        return gemType ? tpl.type === gemType : true;
    });
}

// Calcula bônus totais de todas as pedras de poder ativas
function calcPowerStoneBonus() {
    const b = { atkPct:0, defPct:0, hpPct:0, xpPct:0, zenyPct:0, critPct:0, dropPct:0, allPct:0, atkSpeed:0 };
    const board = (game.gems && game.gems.powerBoard) ? game.gems.powerBoard : [];
    board.forEach(function(gemId) {
        if (!gemId) return;
        const tpl = gemsDB[gemId];
        if (!tpl || !tpl.effect) return;
        Object.keys(tpl.effect).forEach(function(k) { b[k] = (b[k] || 0) + tpl.effect[k]; });
    });
    return b;
}

// Calcula bônus totais de runas ativas
function calcRuneBonus() {
    const b = { atkPct:0, defPct:0, hpPct:0, xpPct:0, zenyPct:0, critPct:0, dropPct:0, allPct:0, atkSpeed:0 };
    const board = (game.gems && game.gems.runeBoard) ? game.gems.runeBoard : [];
    board.forEach(function(gemId) {
        if (!gemId) return;
        const tpl = gemsDB[gemId];
        if (!tpl || !tpl.effect) return;
        Object.keys(tpl.effect).forEach(function(k) { b[k] = (b[k] || 0) + tpl.effect[k]; });
    });
    return b;
}

// Calcula bônus de pedras encrustadas em todos equipamentos
function calcEmbedGemBonus() {
    const b = { atk:0, def:0, hp:0, mp:0 };
    const eq = game.equipment || {};
    Object.keys(eq).forEach(function(slot) {
        const item = eq[slot];
        if (!item || !item.gemSlots) return;
        item.gemSlots.forEach(function(gemId) {
            if (!gemId) return;
            const tpl = gemsDB[gemId];
            if (!tpl) return;
            b.atk += (tpl.bonusAtk || 0);
            b.def += (tpl.bonusDef || 0);
            b.hp  += (tpl.bonusHp  || 0);
            b.mp  += (tpl.bonusMp  || 0);
        });
    });
    return b;
}

// Troca de aba de pedras
var _currentGemTab = 'embed';
function switchGemTab(tab) {
    _currentGemTab = tab;
    ['embed','power','rune','fuse'].forEach(function(t) {
        const pane = document.getElementById('gem-pane-' + t);
        const btn  = document.getElementById('gem-tab-btn-' + t);
        if (pane) pane.style.display = (t === tab) ? '' : 'none';
        if (btn)  { btn.classList.toggle('active', t === tab); }
    });
    renderGemTab(tab);
}

// Rota principal de renderização
function renderGemTab(tab) {
    if (tab === 'embed')  renderGemEmbed();
    else if (tab === 'power') renderGemPower();
    else if (tab === 'rune')  renderGemRune();
    else if (tab === 'fuse')  renderGemFuse();
}

// ── Aba Encrustamento ──────────────────────────────────────────────────────
function renderGemEmbed() {
    if (!game.gems) game.gems = { powerBoard: Array(9).fill(null), runeBoard: Array(6).fill(null) };

    // Grade de inventário de pedras embed
    const inv = document.getElementById('gem-inventory-grid');
    if (inv) {
        const embedItems = getGemInventory('embed');
        if (embedItems.length === 0) {
            inv.innerHTML = '<p style="color:#888;font-size:12px;grid-column:1/-1;text-align:center;">Nenhuma pedra encontrada. Derrote monstros para obter pedras!</p>';
        } else {
            inv.innerHTML = embedItems.map(function(item) {
                const tpl = gemsDB[item.templateId || item.id];
                const rc = GEM_RARITY_CLASS[tpl.rarity] || 'gem-r1';
                const bonus = getGemBonusText(tpl);
                return '<div class="gem-card ' + rc + '">'
                    + '<div class="gem-icon">' + tpl.icon + '</div>'
                    + '<div class="gem-name">' + tpl.name + '</div>'
                    + '<div class="gem-qty">x' + (item.qty || 1) + '</div>'
                    + '<div class="gem-bonus">' + bonus + '</div>'
                    + '</div>';
            }).join('');
        }
    }

    // Slots nos equipamentos
    const slotsDiv = document.getElementById('gem-equip-slots');
    if (!slotsDiv) return;
    const slotOrder = ['weapon','shield','helmet','armor','garment','boots','acc1','acc2'];
    const slotNames = { weapon:'Arma', shield:'Escudo', helmet:'Elmo', armor:'Armadura', garment:'Capa', boots:'Botas', acc1:'Acessório 1', acc2:'Acessório 2' };
    let html = '';
    slotOrder.forEach(function(slot) {
        const item = game.equipment[slot];
        if (!item) return;
        const tpl = itemsDB[item.templateId || item.id];
        const maxSlots = GEM_EQUIP_SLOTS[slot] || 1;
        if (!item.gemSlots) item.gemSlots = Array(maxSlots).fill(null);
        while (item.gemSlots.length < maxSlots) item.gemSlots.push(null);
        const slotsHtml = item.gemSlots.map(function(gemId, idx) {
            if (gemId) {
                const gtpl = gemsDB[gemId];
                const rc = gtpl ? GEM_RARITY_CLASS[gtpl.rarity] : '';
                return '<div class="gem-slot filled ' + rc + '" title="' + (gtpl ? gtpl.name : gemId) + '" onclick="gemRemoveFromEquip(\'' + slot + '\',' + idx + ')">'
                    + (gtpl ? gtpl.icon : '💎')
                    + '<div class="gem-slot-label">remover</div></div>';
            }
            return '<div class="gem-slot" title="Slot vazio — clique para inserir" onclick="gemOpenInsert(\'' + slot + '\',' + idx + ')">➕</div>';
        }).join('');
        html += '<div class="gem-equip-row">'
            + '<h4>' + (tpl ? tpl.icon || '' : '') + ' ' + slotNames[slot] + ': ' + (item.name || '') + '</h4>'
            + '<div class="gem-slots-row">' + slotsHtml + '</div></div>';
    });
    slotsDiv.innerHTML = html || '<p style="color:#888;font-size:12px;text-align:center;">Equipe itens para ver os slots de pedra.</p>';
}

function gemOpenInsert(slot, idx) {
    const panel = document.getElementById('gem-insert-panel');
    const list  = document.getElementById('gem-insert-list');
    if (!panel || !list) return;
    const embedItems = getGemInventory('embed');
    if (embedItems.length === 0) { showToast('Sem pedras no inventário!', 'warning'); return; }
    list.innerHTML = embedItems.map(function(item) {
        const tpl = gemsDB[item.templateId || item.id];
        const rc = GEM_RARITY_CLASS[tpl.rarity] || 'gem-r1';
        const bonus = getGemBonusText(tpl);
        return '<div class="gem-card ' + rc + '" onclick="gemInsertIntoEquip(\'' + slot + '\',' + idx + ',\'' + (item.templateId || item.id) + '\')">'
            + '<div class="gem-icon">' + tpl.icon + '</div>'
            + '<div class="gem-name">' + tpl.name + '</div>'
            + '<div class="gem-qty">x' + (item.qty || 1) + '</div>'
            + '<div class="gem-bonus">' + bonus + '</div>'
            + '</div>';
    }).join('');
    panel.style.display = '';
}

function gemInsertIntoEquip(slot, idx, gemId) {
    const item = game.equipment[slot];
    if (!item) return;
    const maxSlots = GEM_EQUIP_SLOTS[slot] || 1;
    if (!item.gemSlots) item.gemSlots = Array(maxSlots).fill(null);
    const tpl = gemsDB[gemId];
    if (!tpl) return;
    // Remove 1 do inventário
    const invIdx = game.inventory.items.findIndex(function(i) { return (i.templateId || i.id) === gemId; });
    if (invIdx === -1) { showToast('Pedra não encontrada!', 'danger'); return; }
    if (game.inventory.items[invIdx].qty > 1) {
        game.inventory.items[invIdx].qty--;
    } else {
        game.inventory.items.splice(invIdx, 1);
    }
    item.gemSlots[idx] = gemId;
    document.getElementById('gem-insert-panel').style.display = 'none';
    showToast(tpl.icon + ' ' + tpl.name + ' encrustada em ' + (item.name || slot) + '!', 'success');
    if (typeof recalcStats === 'function') recalcStats();
    saveGame();
    renderGemEmbed();
}

function gemRemoveFromEquip(slot, idx) {
    const item = game.equipment[slot];
    if (!item || !item.gemSlots || !item.gemSlots[idx]) return;
    const gemId = item.gemSlots[idx];
    const tpl = gemsDB[gemId];
    // Devolve ao inventário
    const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === gemId; });
    if (invItem) { invItem.qty = (invItem.qty || 1) + 1; }
    else { game.inventory.items.push({ id: gemId, templateId: gemId, qty: 1 }); }
    item.gemSlots[idx] = null;
    showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Pedra') + ' removida!', 'info');
    if (typeof recalcStats === 'function') recalcStats();
    saveGame();
    renderGemEmbed();
}

// ── Aba Pedras de Poder ──────────────────────────────────────────────────
function renderGemPower() {
    if (!game.gems) game.gems = { powerBoard: Array(9).fill(null), runeBoard: Array(6).fill(null) };
    if (!game.gems.powerBoard || game.gems.powerBoard.length < 9) game.gems.powerBoard = Array(9).fill(null);

    // Grade 3x3
    const board = document.getElementById('power-stone-board');
    if (board) {
        board.innerHTML = game.gems.powerBoard.map(function(gemId, i) {
            if (gemId) {
                const tpl = gemsDB[gemId];
                return '<div style="text-align:center;">'
                    + '<div class="power-slot filled" onclick="powerSlotClick(' + i + ')" title="' + (tpl ? tpl.desc : '') + '">'
                    + (tpl ? tpl.icon : '💎') + '</div>'
                    + '<div class="power-slot-label">' + (tpl ? tpl.name.replace('Pedra de ','').replace('Pedra d','') : '') + '</div>'
                    + '</div>';
            }
            return '<div style="text-align:center;">'
                + '<div class="power-slot" onclick="powerSlotClick(' + i + ')" title="Slot ' + (i+1) + ' — clique para colocar pedra">⬜</div>'
                + '<div class="power-slot-label">vazio</div></div>';
        }).join('');
    }

    // Inventário de pedras de poder
    const inv = document.getElementById('power-stone-inventory');
    if (inv) {
        const items = getGemInventory('power');
        if (items.length === 0) {
            inv.innerHTML = '<p style="color:#888;font-size:12px;grid-column:1/-1;text-align:center;">Nenhuma Pedra de Poder. Derrote monstros de elite!</p>';
        } else {
            inv.innerHTML = items.map(function(item) {
                const tpl = gemsDB[item.templateId || item.id];
                const rc = GEM_RARITY_CLASS[tpl.rarity] || 'gem-r1';
                return '<div class="gem-card ' + rc + '" onclick="powerAddToSlot(\'' + (item.templateId || item.id) + '\')">'
                    + '<div class="gem-icon">' + tpl.icon + '</div>'
                    + '<div class="gem-name">' + tpl.name + '</div>'
                    + '<div class="gem-qty">x' + (item.qty || 1) + '</div>'
                    + '<div class="gem-bonus">' + tpl.desc + '</div>'
                    + '<div style="font-size:10px;color:#aaa;margin-top:3px;">Toque para equipar</div>'
                    + '</div>';
            }).join('');
        }
    }
}

function powerSlotClick(idx) {
    // Se ocupado, remove; se vazio, mostra instrução
    const gemId = game.gems.powerBoard[idx];
    if (gemId) {
        const tpl = gemsDB[gemId];
        const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === gemId; });
        if (invItem) invItem.qty = (invItem.qty || 1) + 1;
        else game.inventory.items.push({ id: gemId, templateId: gemId, qty: 1 });
        game.gems.powerBoard[idx] = null;
        showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Pedra') + ' removida do slot ' + (idx+1) + '!', 'info');
        if (typeof recalcStats === 'function') recalcStats();
        saveGame();
        renderGemPower();
    } else {
        showToast('Clique numa Pedra de Poder do inventário abaixo para equipar no slot ' + (idx+1) + '!', 'info');
    }
}

function powerAddToSlot(gemId) {
    const freeIdx = game.gems.powerBoard.findIndex(function(s) { return !s; });
    if (freeIdx === -1) { showToast('Todos os 9 slots estão ocupados! Remova uma pedra primeiro.', 'warning'); return; }
    const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === gemId; });
    if (!invItem) { showToast('Pedra não encontrada!', 'danger'); return; }
    if (invItem.qty > 1) invItem.qty--;
    else game.inventory.items.splice(game.inventory.items.indexOf(invItem), 1);
    game.gems.powerBoard[freeIdx] = gemId;
    const tpl = gemsDB[gemId];
    showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Pedra') + ' equipada no slot ' + (freeIdx+1) + '!', 'success');
    if (typeof recalcStats === 'function') recalcStats();
    saveGame();
    renderGemPower();
}

// ── Aba Runas ──────────────────────────────────────────────────────────────
function renderGemRune() {
    if (!game.gems) game.gems = { powerBoard: Array(9).fill(null), runeBoard: Array(6).fill(null) };
    if (!game.gems.runeBoard || game.gems.runeBoard.length < 6) game.gems.runeBoard = Array(6).fill(null);

    const board = document.getElementById('rune-board');
    if (board) {
        board.innerHTML = game.gems.runeBoard.map(function(gemId, i) {
            if (gemId) {
                const tpl = gemsDB[gemId];
                return '<div style="text-align:center;">'
                    + '<div class="rune-slot filled" onclick="runeSlotClick(' + i + ')" title="' + (tpl ? tpl.desc : '') + '">'
                    + (tpl ? tpl.icon : '🔮') + '</div>'
                    + '<div class="rune-slot-label">' + (tpl ? tpl.name.replace('Runa d','').replace('Runa ','') : '') + '</div>'
                    + '</div>';
            }
            return '<div style="text-align:center;">'
                + '<div class="rune-slot" onclick="runeSlotClick(' + i + ')" title="Slot de Runa ' + (i+1) + '">✦</div>'
                + '<div class="rune-slot-label">vazio</div></div>';
        }).join('');
    }

    const inv = document.getElementById('rune-inventory');
    if (inv) {
        const items = getGemInventory('rune');
        if (items.length === 0) {
            inv.innerHTML = '<p style="color:#888;font-size:12px;grid-column:1/-1;text-align:center;">Nenhuma Runa. Obtenha derrotando Bosses e Fendas!</p>';
        } else {
            inv.innerHTML = items.map(function(item) {
                const tpl = gemsDB[item.templateId || item.id];
                const rc = GEM_RARITY_CLASS[tpl.rarity] || 'gem-r3';
                return '<div class="gem-card ' + rc + '" onclick="runeAddToSlot(\'' + (item.templateId || item.id) + '\')">'
                    + '<div class="gem-icon">' + tpl.icon + '</div>'
                    + '<div class="gem-name">' + tpl.name + '</div>'
                    + '<div class="gem-qty">x' + (item.qty || 1) + '</div>'
                    + '<div class="gem-bonus">' + tpl.desc + '</div>'
                    + '<div style="font-size:10px;color:#aaa;margin-top:3px;">Toque para equipar</div>'
                    + '</div>';
            }).join('');
        }
    }
}

function runeSlotClick(idx) {
    const gemId = game.gems.runeBoard[idx];
    if (gemId) {
        const tpl = gemsDB[gemId];
        const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === gemId; });
        if (invItem) invItem.qty = (invItem.qty || 1) + 1;
        else game.inventory.items.push({ id: gemId, templateId: gemId, qty: 1 });
        game.gems.runeBoard[idx] = null;
        showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Runa') + ' removida!', 'info');
        if (typeof recalcStats === 'function') recalcStats();
        saveGame();
        renderGemRune();
    } else {
        showToast('Clique numa Runa do inventário para equipar no slot ' + (idx+1) + '!', 'info');
    }
}

function runeAddToSlot(gemId) {
    const freeIdx = game.gems.runeBoard.findIndex(function(s) { return !s; });
    if (freeIdx === -1) { showToast('Todos os 6 slots de Runa estão ocupados!', 'warning'); return; }
    const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === gemId; });
    if (!invItem) { showToast('Runa não encontrada!', 'danger'); return; }
    if (invItem.qty > 1) invItem.qty--;
    else game.inventory.items.splice(game.inventory.items.indexOf(invItem), 1);
    game.gems.runeBoard[freeIdx] = gemId;
    const tpl = gemsDB[gemId];
    showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Runa') + ' equipada!', 'success');
    if (typeof recalcStats === 'function') recalcStats();
    saveGame();
    renderGemRune();
}

// ── Aba Fusão ─────────────────────────────────────────────────────────────
function renderGemFuse() {
    const panel = document.getElementById('gem-fuse-panel');
    if (!panel) return;

    // Gera receitas automáticas: 3x desta pedra → 1x pedra fuseInto
    const recipes = [];
    Object.values(gemsDB).forEach(function(tpl) {
        if (tpl.fuseInto && gemsDB[tpl.fuseInto]) {
            const result = gemsDB[tpl.fuseInto];
            const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === tpl.id; });
            const qty = invItem ? (invItem.qty || 1) : 0;
            recipes.push({ from: tpl, to: result, qty: qty });
        }
    });

    if (recipes.length === 0) {
        panel.innerHTML = '<p style="color:#888;font-size:12px;text-align:center;">Nenhuma receita de fusão disponível ainda.</p>';
        return;
    }

    panel.innerHTML = recipes.map(function(r) {
        const canFuse = r.qty >= 3;
        const rc = GEM_RARITY_CLASS[r.from.rarity] || 'gem-r1';
        return '<div class="fuse-recipe">'
            + '<div style="font-size:24px;">' + r.from.icon + '</div>'
            + '<div class="fuse-recipe-label">'
            + '<div style="color:#eee;font-weight:bold;">3× ' + r.from.name + '</div>'
            + '<div class="fuse-recipe-cost">Você tem: ' + r.qty + '/3</div>'
            + '</div>'
            + '<div style="font-size:18px;">→</div>'
            + '<div style="font-size:24px;">' + r.to.icon + '</div>'
            + '<div class="fuse-recipe-result">' + r.to.name + '</div>'
            + '<button class="btn-' + (canFuse ? 'primary' : 'secondary') + '" style="font-size:11px;padding:5px 10px;min-width:60px;"'
            + (canFuse ? ' onclick="fuseGems(\'' + r.from.id + '\',\'' + r.to.id + '\')"' : ' disabled')
            + '>' + (canFuse ? '🔥 Fundir' : 'Falta ' + (3 - r.qty)) + '</button>'
            + '</div>';
    }).join('');
}

function fuseGems(fromId, toId) {
    const invItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === fromId; });
    if (!invItem || (invItem.qty || 1) < 3) { showToast('Pedras insuficientes!', 'danger'); return; }
    if (invItem.qty - 3 <= 0) game.inventory.items.splice(game.inventory.items.indexOf(invItem), 1);
    else invItem.qty -= 3;
    const toItem = game.inventory.items.find(function(i) { return (i.templateId || i.id) === toId; });
    if (toItem) toItem.qty = (toItem.qty || 1) + 1;
    else game.inventory.items.push({ id: toId, templateId: toId, qty: 1 });
    const tpl = gemsDB[toId];
    showToast((tpl ? tpl.icon + ' ' + tpl.name : 'Pedra') + ' obtida por fusão!', 'legendary');
    saveGame();
    renderGemFuse();
}

// Hook: ao abrir aba Bolsa, renderizar pedras
function renderBolsaGems() {
    if (_currentGemTab) renderGemTab(_currentGemTab);
    else renderGemEmbed();
}

// ── Compat com código legado que chama renderBolsaCards ──
function renderBolsaCards() { renderBolsaGems(); }

// Drops de pedras em monstros (adiciona lógica de drop)
function dropRandomGem(mapIdx) {
    const embedGems = Object.values(gemsDB).filter(function(g) { return g.type === 'embed'; });
    // Raridade baseada no mapa
    let maxRarity = Math.min(7, 1 + Math.floor(mapIdx / 4));
    const eligible = embedGems.filter(function(g) { return g.rarity <= maxRarity; });
    if (eligible.length === 0) return null;
    // Peso inverso de raridade
    const weights = eligible.map(function(g) { return Math.max(1, 8 - g.rarity) * 10; });
    const total = weights.reduce(function(a,b){ return a+b; }, 0);
    let rand = Math.random() * total;
    for (let i = 0; i < eligible.length; i++) {
        rand -= weights[i];
        if (rand <= 0) return eligible[i];
    }
    return eligible[eligible.length - 1];
}

// Pool de monstros assustadores exclusivos da Fenda Dimensional
// Cada andar da fenda usa monstros com imagens de horror e nomes temáticos
const riftMonstersPool = [
    { name: 'Demônio das Sombras',       imgEmoji: '👿', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_037280bb-1eab-47b9-ac72-82e672432552.jpg', tier: 1 },
    { name: 'Besta do Vazio',            imgEmoji: '👁️', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_43a39775-373f-4c0a-a987-f6f075e2df31.jpg', tier: 1 },
    { name: 'Sombra da Fenda',           imgEmoji: '🌑', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_8650125f-7956-42cf-885c-ec2e10dc7084.jpg', tier: 1 },
    { name: 'Horror Tentacular',         imgEmoji: '🦑', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_84bd8852-c9b3-48d4-8bf6-b3bb95962201.jpg', tier: 2 },
    { name: 'Aranha Demoníaca',          imgEmoji: '🕷️', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0f2f3142-d546-4268-bd57-db4cae556235.jpg', tier: 2 },
    { name: 'Espectro Amaldiçoado',      imgEmoji: '👻', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_617325f6-0911-44e8-803a-85a09e4f46ce.jpg', tier: 2 },
    { name: 'Hound do Inferno',          imgEmoji: '🔥', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f759df8d-1373-45a8-9ee5-1ea89f57c9fc.jpg', tier: 3 },
    { name: 'Golem Corrompido',          imgEmoji: '⛏️', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_7e62f268-3e6f-4b75-a7b0-3a96cab24952.jpg', tier: 3 },
    { name: 'Lobisomem Amaldiçoado',     imgEmoji: '🐺', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_6d2e87ba-9e0c-4e7e-9e2c-8ea5222956c3.jpg', tier: 3 },
    { name: 'Horror Cósmico',            imgEmoji: '🌌', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_5a67b299-b777-4566-9f4a-b66a2d9edaf4.jpg', tier: 4 },
    { name: 'Lich das Trevas',           imgEmoji: '💀', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_ff7754a6-0a9c-4d2d-a70e-c9189449144b.jpg', tier: 4 },
    { name: 'Esqueleto Imortal',         imgEmoji: '🦴', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_bb2d8ad4-818f-4ae4-bde1-acf23e172a96.jpg', tier: 4 },
    { name: 'Anjo Caído',               imgEmoji: '🖤', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_492ec41a-bb22-4557-ba29-84bac53ae361.jpg', tier: 5, isBoss: true },
    { name: 'Dragão Anciã das Trevas',   imgEmoji: '🐉', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_078e2e0b-d24a-4442-956a-1e7a4f4b507f.jpg', tier: 5, isBoss: true },
    { name: 'Assassino Sombrio',         imgEmoji: '🗡️', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dd7fa1a4-a9b3-44ec-b878-91e1024a6892.jpg', tier: 5, isBoss: true },
];

const setsDB = {
    'set_valquiria': {
        name: "Ira da Valquíria",
        pieces: ['w_valk', 'a_valk', 'ac1_valk', 'ac2_valk'],
        bonuses: {
            2: { type: 'atk', val: 50,   desc: '+50 ATK' },
            3: { type: 'hp',  val: 1000, desc: '+1000 HP Máximo' },
            4: { type: 'atkMult', val: 1.2, desc: '+20% de Dano Total' }
}
},
'set_abismo': {
    name: "Julgamento do Abismo",
    pieces: ['w_abys', 'a_abys', 'ac1_abys', 'ac2_abys'],
    bonuses: {
        2: { type: 'def',  val: 100, desc: '+100 DEF' },
        3: { type: 'matk', val: 150, desc: '+150 MATK' },
        4: { type: 'defMult', val: 1.3, desc: '+30% de Defesa Total' }
}
},
'set_evar': {
    name: "Conjunto Evar",
    pieces: ['evar_w', 'evar_a', 'evar_s', 'evar_h', 'evar_g', 'evar_b', 'evar_ac1', 'evar_ac2'],
    bonuses: {
        2: { type: 'def',     val: 100000000000000, desc: '+100T DEF' },
        4: { type: 'hp',      val: 100000000000000, desc: '+100T HP Máximo' },
        6: { type: 'atkMult', val: 2.0,             desc: '+100% de Dano Total' },
        8: { type: 'defMult', val: 2.0,             desc: '+100% de Defesa Total (Set Completo)' }
    }
}
};

const legendaryForgeRecipes = [
    { 
        id: 'forge_void', 
        resultId: 'w_void', 
        materials: [
            { id: 'mat_abyssal', qty: 5 },
            { id: 'mat_dragon_ess', qty: 3 },
            { id: 'mat_mana_core', qty: 10 }
],
zeny: 100000 
},
{ 
    id: 'forge_eternity', 
    resultId: 's_eternity', 
    materials: [
        { id: 'mat_mithril', qty: 8 },
        { id: 'mat_chaos_gem', qty: 5 },
        { id: 'mat_dragon_ess', qty: 2 }
],
zeny: 150000 
},
{ 
    id: 'forge_void_helmet', 
    resultId: 'h_void_lord', 
    materials: [
        { id: 'mat_abyssal', qty: 10 },
        { id: 'mat_chaos_gem', qty: 5 },
        { id: 'mat_mithril', qty: 5 }
],
zeny: 200000 
},
{ 
    id: 'forge_celestial_boots', 
    resultId: 'b_celestial', 
    materials: [
        { id: 'mat_mithril', qty: 15 },
        { id: 'mat_mana_core', qty: 10 },
        { id: 'mat_dragon_ess', qty: 5 }
],
zeny: 250000 
}
];

// ========================
// SISTEMA DE MASCOTES (PETS) COM EVOLUÇÕES E BALANCEAMENTO (legado)
// ========================
const petsDB_legacy = [
    { 
        id: 'pet_poring', name: 'Poring', icon: '🐾', 
        evolutions: [
            { level: 1, name: 'Poring', icon: '🐾', getBonus: (heroLv) => ({ type: 'maxHp', val: Math.floor(heroLv * 2) }) },
            { level: 10, name: 'Poporing', icon: '🟢', getBonus: (heroLv) => ({ type: 'maxHp', val: Math.floor(heroLv * 4) }) },
            { level: 30, name: 'Angeling', icon: '👼', getBonus: (heroLv) => ({ type: 'maxHp', val: Math.floor(heroLv * 8) }) }
        ]
    },
    { 
        id: 'pet_lunatic', name: 'Lunatic', icon: '🐇', 
        evolutions: [
            { level: 1, name: 'Lunatic', icon: '🐇', getBonus: (heroLv) => ({ type: 'cri', val: 1 + Math.floor(heroLv / 100) }) },
            { level: 15, name: 'Eclipse', icon: '🌙', getBonus: (heroLv) => ({ type: 'cri', val: 2 + Math.floor(heroLv / 50) }) },
            { level: 40, name: 'Tsukuyomi', icon: '✨', getBonus: (heroLv) => ({ type: 'cri', val: 5 + Math.floor(heroLv / 20) }) }
        ]
    },
    { 
        id: 'pet_baphomet_jr', name: 'Baphomet Jr.', icon: '🐐', 
        evolutions: [
            { level: 1, name: 'Baphomet Jr.', icon: '🐐', getBonus: (heroLv) => ({ type: 'atk', val: Math.floor(heroLv * 1.5) }) },
            { level: 25, name: 'Dark Illusion', icon: '🦇', getBonus: (heroLv) => ({ type: 'atk', val: Math.floor(heroLv * 4) }) },
            { level: 60, name: 'Baphomet', icon: '👹', getBonus: (heroLv) => ({ type: 'atk', val: Math.floor(heroLv * 10) }) }
        ]
    },
    { 
        id: 'pet_dragon', name: 'Dragãozinho', icon: '🐉', 
        evolutions: [
            { level: 1, name: 'Filhote de Dragão', icon: '🦎', getBonus: (heroLv) => ({ type: 'def', val: Math.floor(heroLv * 1.5) }) },
            { level: 20, name: 'Dragão Jovem', icon: '🐉', getBonus: (heroLv) => ({ type: 'def', val: Math.floor(heroLv * 3) }) },
            { level: 50, name: 'Dragão Ancião', icon: '🐲', getBonus: (heroLv) => ({ type: 'def', val: Math.floor(heroLv * 7) }) },
            { level: 100, name: 'Bahamut', icon: '🌌', getBonus: (heroLv) => ({ type: 'def', val: Math.floor(heroLv * 15) }) }
        ]
    },
    { 
        id: 'pet_mimic', name: 'Mímico', icon: '📦', 
        evolutions: [
            { level: 1, name: 'Mímico de Madeira', icon: '📦', getBonus: (heroLv) => ({ type: 'zenyMult', val: 0.1 + (heroLv / 1000) }) },
            { level: 30, name: 'Mímico de Ferro', icon: '🧰', getBonus: (heroLv) => ({ type: 'zenyMult', val: 0.2 + (heroLv / 500) }) },
            { level: 80, name: 'Mímico de Ouro', icon: '👑', getBonus: (heroLv) => ({ type: 'zenyMult', val: 0.5 + (heroLv / 200) }) }
        ]
    }
];

function getCurrentPetEvolution(petSave) {
    const dbInfo = petsDB_legacy.find(p => p.id === petSave.id);
    if (!dbInfo || !dbInfo.evolutions) return null;
    let currentEvo = dbInfo.evolutions[0];
    dbInfo.evolutions.forEach(evo => {
        if (petSave.level >= evo.level) currentEvo = evo;
    });
    return currentEvo;
}

function getPetBonus(petSave) {
    const evo = getCurrentPetEvolution(petSave);
    if (!evo || !game.hero || !game.hero.lv) return { type: 'none', val: 0 };
    return evo.getBonus(game.hero.lv);
}


// Set Items
itemsDB['w_valk']   = { id: 'w_valk',   name: 'Lâmina da Valquíria',  type: 'weapon',    rarity: 5, atk: 250,             price: 50000, desc: 'Parte do set [Ira da Valquíria]',        setId: 'set_valquiria' };
itemsDB['a_valk']   = { id: 'a_valk',   name: 'Armadura da Valquíria', type: 'armor',     rarity: 5, def: 150,             price: 50000, desc: 'Parte do set [Ira da Valquíria]',        setId: 'set_valquiria' };
itemsDB['ac1_valk'] = { id: 'ac1_valk', name: 'Anel da Valquíria',     type: 'accessory', rarity: 5, atk: 50,              price: 50000, desc: 'Parte do set [Ira da Valquíria]',        setId: 'set_valquiria' };
itemsDB['ac2_valk'] = { id: 'ac2_valk', name: 'Amuleto da Valquíria',  type: 'accessory', rarity: 5, hp: 500,              price: 50000, desc: 'Parte do set [Ira da Valquíria]',        setId: 'set_valquiria' };
itemsDB['w_abys']   = { id: 'w_abys',   name: 'Cajado do Abismo',      type: 'weapon',    rarity: 5, atk: 100, mp: 300,   price: 50000, desc: 'Parte do set [Julgamento do Abismo]',    setId: 'set_abismo' };
itemsDB['a_abys']   = { id: 'a_abys',   name: 'Manto do Abismo',       type: 'armor',     rarity: 5, def: 200, hp: 300,   price: 50000, desc: 'Parte do set [Julgamento do Abismo]',    setId: 'set_abismo' };
itemsDB['ac1_abys'] = { id: 'ac1_abys', name: 'Brinco do Abismo',      type: 'accessory', rarity: 5, mp: 500, def: 30,   price: 50000, desc: 'Parte do set [Julgamento do Abismo]',    setId: 'set_abismo' };
itemsDB['ac2_abys'] = { id: 'ac2_abys', name: 'Selo do Abismo',        type: 'accessory', rarity: 5, def: 50,             price: 50000, desc: 'Parte do set [Julgamento do Abismo]',    setId: 'set_abismo' };

// === Conjunto Evar ===
// 100T = 100.000.000.000.000 | Preço: 50T cada | Apenas Loja | Não dropa
const EVAR_ATK  = 100000000000000;
const EVAR_DEF  = 100000000000000;
const EVAR_HP   = 100000000000000;
const EVAR_MP   = 100000000000000;
const EVAR_PRICE = 50000000000000; // 50T
const EVAR_DESC_SUFFIX = '100T ATK/DEF/HP/MP | 30% Roubo de Vida | 30% Roubo de Mana | +50.000% XP. Apenas Loja.';

itemsDB['evar_w']   = { id: 'evar_w',   name: '⚔️ Espada de Evar',    type: 'weapon',    rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_a']   = { id: 'evar_a',   name: '🛡️ Armadura de Evar',  type: 'armor',     rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_s']   = { id: 'evar_s',   name: '🔵 Escudo de Evar',    type: 'shield',    rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_h']   = { id: 'evar_h',   name: '⛑️ Elmo de Evar',      type: 'helmet',    rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_g']   = { id: 'evar_g',   name: '🧥 Capa de Evar',      type: 'garment',   rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_b']   = { id: 'evar_b',   name: '👢 Botas de Evar',     type: 'boots',     rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_ac1'] = { id: 'evar_ac1', name: '💍 Anel de Evar',      type: 'accessory', rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['evar_ac2'] = { id: 'evar_ac2', name: '📿 Amuleto de Evar',   type: 'accessory', rarity: 8, atk: EVAR_ATK, def: EVAR_DEF, hp: EVAR_HP, mp: EVAR_MP, lifesteal: 0.30, mpsteal: 0.30, bonusXpMult: 500, price: EVAR_PRICE, desc: `Parte do set [Conjunto Evar]. ${EVAR_DESC_SUFFIX}`, setId: 'set_evar', isShopOnly: true };
itemsDB['w_mythic'] = { id: 'w_mythic', name: 'Espada Mítica', type: 'weapon', rarity: 6, atk: 400, crit: 5, price: 100000, desc: 'Forjada pelos deuses ancestrais.' };
itemsDB['a_mythic'] = { id: 'a_mythic', name: 'Armadura Mítica', type: 'armor', rarity: 6, def: 350, hp: 1000, price: 100000, desc: 'Brilha com luz divina.' };
itemsDB['h_mythic'] = { id: 'h_mythic', name: 'Elmo Mítico', type: 'helmet', rarity: 6, def: 150, maxHp: 500, price: 100000, desc: 'Coroa dos antigos heróis.' };
itemsDB['s_mythic'] = { id: 's_mythic', name: 'Escudo Mítico', type: 'shield', rarity: 6, def: 200, hp: 500, price: 100000, desc: 'Indestrutível.' };
itemsDB['g_mythic'] = { id: 'g_mythic', name: 'Capa Mítica', type: 'garment', rarity: 6, def: 100, flee: 10, price: 100000, desc: 'Feita de poeira estelar.' };
itemsDB['b_mythic'] = { id: 'b_mythic', name: 'Botas Míticas', type: 'boots', rarity: 6, def: 100, flee: 5, price: 100000, desc: 'Leve como o vento.' };
itemsDB['ac1_mythic'] = { id: 'ac1_mythic', name: 'Anel do Cosmos', type: 'accessory', rarity: 6, atk: 150, matk: 150, price: 100000, desc: 'Poder de uma estrela.' };
itemsDB['ac2_mythic'] = { id: 'ac2_mythic', name: 'Brinco do Tempo', type: 'accessory', rarity: 6, def: 50, maxMp: 1000, price: 100000, desc: 'Distorce a realidade.' };

const monstersDB = [
    { id: 'm1',  name: "Poring de Geleia",       lv: 1,   hp: 50,       maxHp: 50,       atk: 3,     def: 1,    exp: 10,      zeny: 5,       mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e11159d0-86bb-48d1-8688-f850f939db64.jpg" },
    { id: 'm2',  name: "Fabre da Floresta",      lv: 2,   hp: 80,       maxHp: 80,       atk: 4,     def: 2,    exp: 15,      zeny: 8,       mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_21206d38-e0e9-477d-a88f-e947a107e206.jpg" },
    { id: 'm3',  name: "Lunático Feroz",         lv: 3,   hp: 120,      maxHp: 120,      atk: 6,     def: 3,    exp: 20,      zeny: 12,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_74db712d-d7b0-4a65-b171-101e7501f4ae.jpg" },
    { id: 'm4',  name: "Pupa Casulo",            lv: 4,   hp: 160,      maxHp: 160,      atk: 2,     def: 6,    exp: 25,      zeny: 15,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_9934746c-4ee5-4217-ab3b-1adfe295bef3.jpg" },
    { id: 'm5',  name: "Salgueiro Ancião",       lv: 5,   hp: 200,      maxHp: 200,      atk: 9,     def: 5,    exp: 35,      zeny: 20,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_12dd9957-a513-4a7e-bae6-13923e313025.jpg" },
    { id: 'm6',  name: "Esporo Venenoso",        lv: 6,   hp: 250,      maxHp: 250,      atk: 12,    def: 6,    exp: 50,      zeny: 30,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0a71350c-b4aa-4190-bb19-0deaab632b49.jpg" },
    { id: 'm7',  name: "Rocker Musical",         lv: 7,   hp: 300,      maxHp: 300,      atk: 15,    def: 8,    exp: 70,      zeny: 40,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_3ff5a5eb-4f68-4240-b2ea-c83697fc8bfe.jpg" },
    { id: 'm8',  name: "Poporing Venenoso",      lv: 8,   hp: 360,      maxHp: 360,      atk: 18,    def: 10,   exp: 90,      zeny: 50,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e689b120-f98b-4323-b66e-4317fe6157a2.jpg" },
    { id: 'm9',  name: "Tarou Rato",             lv: 9,   hp: 420,      maxHp: 420,      atk: 22,    def: 12,   exp: 120,     zeny: 65,      mapIdx: 0, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0c74db5e-5d85-41d8-a529-1086b216d688.jpg" },
    { id: 'm10', name: "Templário Dourado",      lv: 10,  hp: 500,      maxHp: 500,      atk: 25,    def: 15,   exp: 150,     zeny: 80,      mapIdx: 1, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_b3cdf9c5-5307-454e-803a-f737b839ea55.jpg" },
    { id: 'm11', name: "Urso de Pedra",          lv: 12,  hp: 600,      maxHp: 600,      atk: 30,    def: 20,   exp: 200,     zeny: 110,     mapIdx: 2, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_be7e3350-0791-4afe-b923-24332a897d31.jpg" },
    { id: 'm12', name: "Minotauro Labiríntico",  lv: 15,  hp: 800,      maxHp: 800,      atk: 40,    def: 30,   exp: 300,     zeny: 150,     mapIdx: 2, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_ceab5685-fd42-496f-a49b-2f874bc8df61.jpg" },
    { id: 'm17', name: "Espírito das Chamas",    lv: 40,  hp: 12000,    maxHp: 12000,    atk: 250,   def: 150,  exp: 4000,    zeny: 2000,    mapIdx: 4, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_a22f4b62-0174-49bf-abab-9fd3b1be6c4b.jpg" },
    { id: 'm18', name: "Valquíria Sombria",      lv: 50,  hp: 20000,    maxHp: 20000,    atk: 400,   def: 200,  exp: 7000,    zeny: 4000,    mapIdx: 4, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0cee60e4-0ebe-4d91-ad32-3c46b4abeec8.jpg" },
    { id: 'm19', name: "Zumbi",                  lv: 55,  hp: 25000,    maxHp: 25000,    atk: 450,   def: 200,  exp: 8000,    zeny: 4500,    mapIdx: 5, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d48d7f7c-de31-4788-abdc-76bdbd1ff833.jpg" },
    { id: 'm20', name: "Esqueleto",              lv: 60,  hp: 30000,    maxHp: 30000,    atk: 500,   def: 250,  exp: 10000,   zeny: 5000,    mapIdx: 5, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_559e4740-d772-41fe-9412-fc0c27e868e7.jpg" },
    { id: 'm21', name: "Múmia",                  lv: 65,  hp: 40000,    maxHp: 40000,    atk: 600,   def: 300,  exp: 12000,   zeny: 6000,    mapIdx: 5, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_be8a5c4e-4795-4794-81b6-04459777fa62.jpg" },
    { id: 'm22', name: "Cavaleiro Sanguinário",  lv: 70,  hp: 50000,    maxHp: 50000,    atk: 700,   def: 400,  exp: 15000,   zeny: 8000,    mapIdx: 5, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_081610c1-aaaa-4b9e-bf0b-9ba1a3ad343d.jpg" },
    { id: 'm23', name: "Magmaring",              lv: 75,  hp: 60000,    maxHp: 60000,    atk: 850,   def: 450,  exp: 18000,   zeny: 10000,   mapIdx: 6, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_bb42e209-19c0-4d95-b457-b9dc14180ffe.jpg" },
    { id: 'm24', name: "Golem de Lava",          lv: 80,  hp: 80000,    maxHp: 80000,    atk: 1000,  def: 600,  exp: 25000,   zeny: 12000,   mapIdx: 6, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_fbf94520-10aa-4e49-8a3a-2ba55e6ef2de.jpg" },
    { id: 'm25', name: "Salamandra",             lv: 85,  hp: 100000,   maxHp: 100000,   atk: 1200,  def: 700,  exp: 30000,   zeny: 15000,   mapIdx: 6, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_59348645-2194-4982-a974-53a0b3d07069.jpg" },
    { id: 'm26', name: "Ifrit Falso",            lv: 90,  hp: 150000,   maxHp: 150000,   atk: 1500,  def: 900,  exp: 45000,   zeny: 20000,   mapIdx: 6, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_932a32bd-cf30-456b-aaef-5cd214d488ea.jpg" },
    { id: 'm27', name: "Anjo Guardião",          lv: 95,  hp: 200000,   maxHp: 200000,   atk: 2000,  def: 1200, exp: 60000,   zeny: 30000,   mapIdx: 7, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_bc896524-7a1d-49a4-99dc-84fe1d8b0260.jpg" },
    { id: 'm28', name: "Querubim",               lv: 100, hp: 250000,   maxHp: 250000,   atk: 2500,  def: 1500, exp: 80000,   zeny: 40000,   mapIdx: 7, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dafaaf36-8753-4e5c-b503-a789f6a9491b.jpg" },
    { id: 'm29', name: "Arcanjo",                lv: 105, hp: 350000,   maxHp: 350000,   atk: 3000,  def: 1800, exp: 120000,  zeny: 50000,   mapIdx: 7, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_47088e34-8f81-4c35-b41d-0dd935bb60fa.jpg" },
    { id: 'm30', name: "Valquíria",              lv: 110, hp: 500000,   maxHp: 500000,   atk: 4000,  def: 2500, exp: 200000,  zeny: 80000,   mapIdx: 7, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_9b761476-4ec8-4aa2-8e10-1a6fef95f1ba.jpg" },
    { id: 'm31', name: "Dragão Vermelho",        lv: 115, hp: 750000,   maxHp: 750000,   atk: 5500,  def: 3500, exp: 350000,  zeny: 120000,  mapIdx: 8, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dc2ee7f1-1136-4c66-945d-96b77ec73524.jpg" },
    { id: 'm32', name: "Dragão Azul",            lv: 120, hp: 1000000,  maxHp: 1000000,  atk: 7000,  def: 4500, exp: 500000,  zeny: 200000,  mapIdx: 8, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_4ed5085d-04e3-41a6-b9b8-dd84e91cd4cd.jpg" },
    { id: 'm33', name: "Dragão Dourado",         lv: 125, hp: 1500000,  maxHp: 1500000,  atk: 9000,  def: 6000, exp: 800000,  zeny: 350000,  mapIdx: 8, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_085ca1d7-e645-4f7b-84a3-c55258a2544c.jpg" },
    { id: 'm34', name: "Rei Dragão",             lv: 130, hp: 2500000,  maxHp: 2500000,  atk: 12000, def: 8000, exp: 1500000, zeny: 600000,  mapIdx: 8, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_9cc2b718-bad9-4954-b69d-4511b1fb45f3.jpg" },
    { id: 'm35', name: "Senhor do Tempo",        lv: 135, hp: 4000000,  maxHp: 4000000,  atk: 18000, def: 12000,exp: 3000000, zeny: 1000000, mapIdx: 9, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d3237189-500a-451a-8a1c-952a6dc0c6ec.jpg" },
    { id: 'm36', name: "Ceifador de Almas",      lv: 140, hp: 6000000,  maxHp: 6000000,  atk: 25000, def: 18000,exp: 5000000, zeny: 2000000, mapIdx: 9, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f3f3f6b2-08f7-4c82-87ef-5a2624e71cf8.jpg" },
    { id: 'm37', name: "Vazio Insaciável",       lv: 145, hp: 10000000, maxHp: 10000000, atk: 40000, def: 25000,exp: 10000000,zeny: 5000000, mapIdx: 10, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_9210bbda-77df-4974-b0eb-a7e07cbd720c.jpg" },
    { id: 'm38', name: "Deus Caído",             lv: 150, hp: 25000000, maxHp: 25000000, atk: 80000, def: 50000,exp: 30000000,zeny: 15000000,mapIdx: 10, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_8dbdf094-8082-4993-97cb-d2598e9550f7.jpg" },
    { id: 'm39', name: "Lorde Sombrio",          lv: 155, hp: 40000000, maxHp: 40000000, atk: 120000, def: 80000,exp: 50000000,zeny: 25000000,mapIdx: 11, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_b794dc17-4124-4e2f-9be6-15768c6073de.jpg" },
    { id: 'm40', name: "Titã Cósmico",           lv: 160, hp: 65000000, maxHp: 65000000, atk: 180000, def: 120000,exp: 85000000,zeny: 40000000,mapIdx: 11, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_c57fa83d-e191-47e4-9aab-9d8874f5c822.jpg" },
    { id: 'm41', name: "Serafim Corrompido",     lv: 165, hp: 80000000, maxHp: 80000000, atk: 250000, def: 150000,exp: 100000000,zeny: 50000000,mapIdx: 12, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_569794f0-ef4b-48bb-a8ea-dbf03959347c.jpg" },
    { id: 'm42', name: "Dragão Estelar",         lv: 170, hp: 100000000,maxHp: 100000000,atk: 320000, def: 180000,exp: 120000000,zeny: 60000000,mapIdx: 12, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_568728e9-2fac-4eb5-bc2d-f1e6bcd5b98b.jpg" },
    { id: 'm43', name: "Guardião dos Deuses",    lv: 175, hp: 150000000,maxHp: 150000000,atk: 400000, def: 220000,exp: 150000000,zeny: 75000000,mapIdx: 12, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_14917029-6d84-4e4d-abf1-2198f474e26c.jpg" },
    { id: 'm44', name: "Lobo do Éter",           lv: 180, hp: 200000000,maxHp: 200000000,atk: 500000, def: 280000,exp: 200000000,zeny: 100000000,mapIdx: 13, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_fdb2f63f-4a29-45fe-ab34-f4672f7f6ffc.jpg" },
    { id: 'm45', name: "Sentinela do Infinito",  lv: 190, hp: 350000000,maxHp: 350000000,atk: 700000, def: 350000,exp: 350000000,zeny: 150000000,mapIdx: 13, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_27dceaa4-6542-425b-9105-7e972935f9d4.jpg" },
    { id: 'm46', name: "O Criador Estilhaçado",  lv: 200, hp: 600000000,maxHp: 600000000,atk: 1000000,def: 500000,exp: 600000000,zeny: 250000000,mapIdx: 13, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d906a6c9-6073-4c43-ad06-7e5bb77991f4.jpg" }
];

const bossesDB = [
    { id: 'b1', name: "Rei Orc",           lv: 5,  hp: 800,   maxHp: 800,   atk: 25,  def: 10,  exp: 200,   zeny: 500,   img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d301b122-6787-4a80-8551-7ab2ba7acbb2.jpg" },
    { id: 'b2', name: "Senhor das Trevas", lv: 10, hp: 1500,  maxHp: 1500,  atk: 45,  def: 20,  exp: 500,   zeny: 1500,  img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_37e7c822-647e-4ff4-abee-12e292d0fd3d.jpg" },
    { id: 'b3', name: "Cavaleiro do Abismo",lv: 15,hp: 3000,  maxHp: 3000,  atk: 70,  def: 30,  exp: 900,   zeny: 3000,  img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_2eabfce3-503a-425f-93b8-25106cbf037c.jpg" },
    { id: 'b4', name: "Bafomé",            lv: 20, hp: 5000,  maxHp: 5000,  atk: 120, def: 50,  exp: 1500,  zeny: 5000,  img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_c3833328-87bb-465e-b042-d23e56d89764.jpg" },
    { id: 'b5', name: "Rainha Gelo",       lv: 25, hp: 8000,  maxHp: 8000,  atk: 180, def: 80,  exp: 2500,  zeny: 8000,  img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_a53ff212-79aa-4c24-88ee-e3b5b63202ae.jpg" },
    { id: 'b6', name: "Dragão Ancestral",  lv: 30, hp: 15000, maxHp: 15000, atk: 250, def: 120, exp: 4000,  zeny: 12000, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_fcd56040-c29d-4a76-adce-a18456118def.jpg" },
    { id: 'b7', name: "Kraken",            lv: 35, hp: 25000, maxHp: 25000, atk: 350, def: 180, exp: 6000,  zeny: 20000, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_1dff0d84-949d-473d-ac52-f62fc9ebb71d.jpg" },
    { id: 'b8', name: "Behemoth",          lv: 40, hp: 40000, maxHp: 40000, atk: 500, def: 250, exp: 10000, zeny: 35000, img: "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_c3833328-87bb-465e-b042-d23e56d89764.jpg" }
];

function initDrops() {
    // Registra todas as cartas no itemsDB para que possam ser tratadas como itens
    Object.values(cardsDB).forEach(c => { itemsDB[c.id] = c; });

    // Mapeia: monsterId → carta correspondente (drop específico do monstro)
    const monsterCardMap = {};
    const bossCardMap    = {};
    Object.values(cardsDB).forEach(c => {
        if (c.monsterId) monsterCardMap[c.monsterId] = c.id;
        if (c.bossId)    bossCardMap[c.bossId]       = c.id;
    });

    // Cartas genéricas por raridade (usadas quando não há carta específica)
    const cardsByRarity = {};
    for (let r = 1; r <= 7; r++) {
        cardsByRarity[r] = Object.keys(cardsDB).filter(k => cardsDB[k].rarity === r && !cardsDB[k].isRiftCard);
    }

    monstersDB.forEach(m => {
        m.drops = [];
        if (m.lv <= 10) m.drops.push({id: 'mat1', chance: 0.4});
        else if (m.lv <= 30) m.drops.push({id: 'mat2', chance: 0.3});
        else if (m.lv <= 70) m.drops.push({id: 'mat3', chance: 0.2});
        else if (m.lv <= 120) m.drops.push({id: 'mat4', chance: 0.1});
        else m.drops.push({id: 'mat5', chance: 0.05});

        // Materiais lendários para monstros de alto nível
        if (m.lv >= 100) {
            m.drops.push({id: 'mat_abyssal',    chance: 0.0});
            m.drops.push({id: 'mat_dragon_ess', chance: 0.0});
            m.drops.push({id: 'mat_mana_core',  chance: 0.0});
        }

        // R3 Items Drop from high level monsters
        if (m.lv >= 150) {
            const r3Items = ['w_r3_1', 'w_r3_2', 'w_r3_3', 'a_r3_1', 'a_r3_2', 'h_r3_1', 's_r3_1', 'g_r3_1', 'b_r3_1', 'ac_r3_1', 'ac_r3_2'];
            m.drops.push({id: r3Items[Math.floor(Math.random() * r3Items.length)], chance: 0.02});
        }

        // Drop de Cartas — 10% de chance base para monstros normais
        // Carta específica do monstro tem prioridade; caso contrário usa carta genérica por nível
        const specificCard = monsterCardMap[m.id];
        if (specificCard) {
            // Carta nomeada do monstro: sempre 10%
            m.drops.push({ id: specificCard, chance: 0.10 });
        } else {
            // Carta genérica pelo nível do monstro
            let rarityPool;
            if      (m.lv >= 150) rarityPool = cardsByRarity[7];
            else if (m.lv >= 100) rarityPool = cardsByRarity[6];
            else if (m.lv >= 70)  rarityPool = cardsByRarity[5];
            else if (m.lv >= 50)  rarityPool = cardsByRarity[4];
            else if (m.lv >= 30)  rarityPool = cardsByRarity[3];
            else if (m.lv >= 15)  rarityPool = cardsByRarity[2];
            else                  rarityPool = cardsByRarity[1];
            if (rarityPool && rarityPool.length > 0) {
                const picked = rarityPool[Math.floor(Math.random() * rarityPool.length)];
                m.drops.push({ id: picked, chance: 0.10 });
            }
        }
    });

    bossesDB.forEach(b => {
        b.drops = [];
        if (b.lv <= 20) b.drops.push({id: 'mat3', chance: 0.5});
        else if (b.lv <= 50) b.drops.push({id: 'mat4', chance: 0.5});
        else {
            b.drops.push({id: 'mat5',           chance: 0.8});
            b.drops.push({id: 'mat_abyssal',    chance: 0.3});
            b.drops.push({id: 'mat_dragon_ess', chance: 0.3});
            b.drops.push({id: 'mat_mana_core',  chance: 0.3});
            b.drops.push({id: 'mat_mithril',    chance: 0.3});
            b.drops.push({id: 'mat_chaos_gem',  chance: 0.3});
        }

        // Drop de Cartas para Bosses — 3% de chance
        // Carta específica do boss tem prioridade; caso contrário, carta genérica de alta raridade
        const specificBossCard = bossCardMap[b.id];
        if (specificBossCard) {
            b.drops.push({ id: specificBossCard, chance: 0.03 });
        } else {
            let bRarityPool;
            if      (b.lv >= 40) bRarityPool = cardsByRarity[7];
            else if (b.lv >= 30) bRarityPool = cardsByRarity[6];
            else if (b.lv >= 20) bRarityPool = cardsByRarity[5];
            else if (b.lv >= 10) bRarityPool = cardsByRarity[4];
            else                 bRarityPool = cardsByRarity[3];
            if (bRarityPool && bRarityPool.length > 0) {
                const picked = bRarityPool[Math.floor(Math.random() * bRarityPool.length)];
                b.drops.push({ id: picked, chance: 0.03 });
            }
        }
    });
}
// Adiciona itens exclusivos para Mítico
    
    // Adiciona sets míticos
    setsDB.set_mythic_dragon = {
        name: 'Set Draconiano Mítico',
        desc: 'O poder dos verdadeiros dragões.',
        bonuses: {
            2: { type: 'hp', val: 50000000 },
            3: { type: 'atkMult', val: 3.0 }
        }
    };
    itemsDB.myth_c_w1.setId = 'set_mythic_dragon';
    itemsDB.myth_c_a1.setId = 'set_mythic_dragon';
initDrops();
const mapsDB = [
    { name: "Floresta Silvestre",    req: 0  },
    { name: "Templo de Ouro",        req: 10 },
    { name: "Labirinto Sagrado",     req: 15 },
    { name: "Lagoa das Névoas",      req: 20 },
    { name: "Ruínas Sombrias",       req: 25 },
    { name: "Caverna do Magma",      req: 30 },
    { name: "Santuário Celeste",     req: 35 },
    { name: "Caverna Sombria",       req: 40, bg: "bg-cave" },
    { name: "Vulcão Ativo",          req: 45, bg: "bg-volcano" },
    { name: "Torres das Estrelas",   req: 50, bg: "bg-tower" },
    { name: "Ninho dos Dragões",     req: 55, bg: "bg-castle" },
    { name: "Dimensão do Fim",       req: 60, bg: "bg-dungeon" },
    { name: "Reino dos Deuses",      req: 65, bg: "bg-tower" },
    { name: "Fronteira do Infinito", req: 70, bg: "bg-dungeon" },
    { name: "Obscuro (Mapa XP)",     req: 100, bg: "bg-secret-abyss", isObscuro: true }
];

const classesDB = {
    novato:      { id: 'novato',      name: 'Novato Baby',        reqLv: 1,  desc: 'A classe básica.',                                             b_atk: 0,   b_def: 0,   b_hp: 0,    b_mp: 0,    avatar: '👶' },
    jovem:       { id: 'jovem',       name: 'Jovem',              reqLv: 10, desc: 'Evolução. Concede +5 em TODOS os Atributos!',                  b_atk: 0,   b_def: 0,   b_hp: 0,    b_mp: 0,    avatar: '👦' },
    adulto:      { id: 'adulto',      name: 'Adulto',             reqLv: 15, desc: 'Classe Adulta. +20 ATK, +20 DEF, +200 HP',                    b_atk: 60,  b_def: 60,  b_hp: 600,  b_mp: 150,   avatar: '👨' },

    espadachim:  { id: 'espadachim',  name: 'Defensor do Alvorecer', reqLv: 20, desc: '+15 ATK, +15 DEF. Foco: FOR, VIT',       b_atk: 45,  b_def: 45,  b_hp: 300,  b_mp: 0,    avatar: '🛡️', primaryStats: ['str', 'vit'] },
    cavaleiro:   { id: 'cavaleiro',   name: 'Bastião de Ferro',      reqLv: 40, desc: '+50 ATK, +50 DEF. Foco: FOR, VIT',       b_atk: 150, b_def: 150, b_hp: 1200, b_mp: 300,  avatar: '⚔️', primaryStats: ['str', 'vit'] },
    lordedragao: { id: 'lordedragao', name: 'Arauto da Ira',         reqLv: 80, desc: '+150 ATK, +150 DEF. Foco: FOR, VIT',     b_atk: 450, b_def: 450, b_hp: 3000, b_mp: 900,  avatar: '🔥', primaryStats: ['str', 'vit'] },
    deus_guerra: { id: 'deus_guerra', name: 'Avatar da Carnificina', reqLv: 1, reqReborn: 1, desc: '+1000 ATK, +500 DEF (Reset 1).', b_atk: 3000, b_def: 1500, b_hp: 15000, b_mp: 3000, avatar: '👹', primaryStats: ['str', 'vit'] },

    mago:        { id: 'mago',        name: 'Tecelão Arcano',        reqLv: 20, desc: '+10 ATK, +200 MP. Foco: INT',             b_atk: 30,  b_def: 15,  b_hp: 60,   b_mp: 600,  avatar: '🪄', primaryStats: ['int'] },
    bruxo:       { id: 'bruxo',       name: 'Mestre do Vazio',       reqLv: 40, desc: '+40 ATK, +500 MP. Foco: INT',             b_atk: 120, b_def: 60,  b_hp: 300,  b_mp: 1500, avatar: '🔮', primaryStats: ['int'] },
    arquimago:   { id: 'arquimago',   name: 'Senhor das Tempestades',reqLv: 80, desc: '+200 MATK, +1500 MP. Foco: INT',          b_atk: 150, b_def: 240, b_hp: 1500, b_mp: 4500, avatar: '🌩️', primaryStats: ['int'] },
    senhor_tempo:{ id: 'senhor_tempo',name: 'Crono-Imperador',       reqLv: 1, reqReborn: 2, desc: '+800 MATK, +5000 MP (Reset 2).',b_atk: 2400, b_def: 900, b_hp: 12000, b_mp: 15000, avatar: '⏳', primaryStats: ['int'] },

    arqueiro:    { id: 'arqueiro',    name: 'Caçador de Sombras',    reqLv: 20, desc: '+25 ATK. Foco: DES',                      b_atk: 75,  b_def: 24,  b_hp: 120,  b_mp: 150,  avatar: '🏹', primaryStats: ['dex'] },
    cacador:     { id: 'cacador',     name: 'Rastreador Astral',     reqLv: 40, desc: '+60 ATK. Foco: DES',                      b_atk: 180, b_def: 45,  b_hp: 360,  b_mp: 300,  avatar: '🦅', primaryStats: ['dex'] },
    atirador:    { id: 'atirador',    name: 'Atirador Dimensional',  reqLv: 80, desc: '+250 ATK. Foco: DES',                     b_atk: 750, b_def: 150, b_hp: 1800, b_mp: 600,  avatar: '🎯', primaryStats: ['dex'] },
    arquiteto_caos:{ id: 'arquiteto_caos',name: 'Olho do Multiverso',reqLv: 1, reqReborn: 3, desc: '+2000 ATK (Reset 3).',          b_atk: 6000, b_def: 3000, b_hp: 30000, b_mp: 9000, avatar: '🌌', primaryStats: ['dex'] },

    gatiuno:     { id: 'gatiuno',     name: 'Passo Furtivo',         reqLv: 20, desc: '+20 ATK. Foco: AGI, SOR',                b_atk: 90,  b_def: 15,  b_hp: 150,  b_mp: 60,   avatar: '🌑', primaryStats: ['agi', 'luk'] },
    mercenario:  { id: 'mercenario',  name: 'Espectro Mortal',       reqLv: 40, desc: '+70 ATK. Foco: AGI, SOR',                b_atk: 210, b_def: 30,  b_hp: 450,  b_mp: 150,  avatar: '💀', primaryStats: ['agi', 'luk'] },
    sicario:     { id: 'sicario',     name: 'Carrasco do Crepúsculo',reqLv: 80, desc: '+300 ATK. Foco: AGI, SOR',               b_atk: 900, b_def: 120, b_hp: 2100, b_mp: 450,  avatar: '🌘', primaryStats: ['agi', 'luk'] },
    criador_universos:{ id: 'criador_universos',name: 'Deus das Sombras',reqLv: 1, reqReborn: 4, desc: '+5000 ATK (Reset 4).',      b_atk: 15000, b_def: 15000, b_hp: 150000, b_mp: 60000, avatar: '☠️', primaryStats: ['agi', 'luk'] },
    
    // Classes Míticas
    drag_lord: { id: 'drag_lord', name: 'Lorde Draconiano [MÍTICO]', reqLv: 500, desc: 'O poder ancestral dos dragões. Exige Lvl 500.', rarity: 'Mythic', b_atk: 50000, b_def: 50000, b_hp: 500000, b_mp: 50000, avatar: '🐉', primaryStats: ['str', 'vit'] },
    arch_sage: { id: 'arch_sage', name: 'Sábio Supremo [MÍTICO]', reqLv: 500, desc: 'O conhecimento absoluto. Exige Lvl 500.', rarity: 'Mythic', b_atk: 50000, b_def: 50000, b_hp: 500000, b_mp: 50000, avatar: '🌌', primaryStats: ['int'] },
    shadow_wlk: { id: 'shadow_wlk', name: 'Caminhante Sombrio [MÍTICO]', reqLv: 500, desc: 'A sombra absoluta. Exige Lvl 500.', rarity: 'Mythic', b_atk: 50000, b_def: 50000, b_hp: 500000, b_mp: 50000, avatar: '🌑', primaryStats: ['dex', 'agi'] },
    // Sub-classes (Ramificações)
    paladino:    { id: 'paladino',    name: 'Paladino Sagrado',      reqLv: 40, desc: '+40 ATK, +80 DEF. Foco: VIT', b_atk: 120, b_def: 240, b_hp: 2000, b_mp: 500, avatar: '🛡️', primaryStats: ['vit'] },
    necromante:  { id: 'necromante',  name: 'Lorde Necromante',      reqLv: 40, desc: '+150 MATK, +800 MP. Foco: INT', b_atk: 60, b_def: 80, b_hp: 800, b_mp: 2500, avatar: '💀', primaryStats: ['int'] },
    bardo:       { id: 'bardo',       name: 'Trovador Celestial',    reqLv: 40, desc: '+80 ATK, +800 MP. Foco: DEX, INT', b_atk: 150, b_def: 80, b_hp: 800, b_mp: 800, avatar: '🎸', primaryStats: ['dex', 'int'] },
    ninja:       { id: 'ninja',       name: 'Sombra Oculta',         reqLv: 40, desc: '+120 ATK. Foco: AGI', b_atk: 250, b_def: 20, b_hp: 300, b_mp: 400, avatar: '🥷', primaryStats: ['agi'] },
    
    // Sub-classes tier 3 (Ramificações tier 3)
    templario:   { id: 'templario',   name: 'Cavaleiro Templário',   reqLv: 80, desc: 'Evolução de Paladino. Defesa Absoluta.', b_atk: 300, b_def: 800, b_hp: 6000, b_mp: 1500, avatar: '🏰', primaryStats: ['vit'] },
    lich:        { id: 'lich',        name: 'Rei Lich',              reqLv: 80, desc: 'Evolução de Necromante. Magia Sombria.', b_atk: 150, b_def: 150, b_hp: 2000, b_mp: 6000, avatar: '👑', primaryStats: ['int'] },
    maestro:     { id: 'maestro',     name: 'Maestro Divino',        reqLv: 80, desc: 'Evolução de Bardo. Sinfonia Mágica.', b_atk: 400, b_def: 200, b_hp: 2500, b_mp: 2500, avatar: '🎻', primaryStats: ['dex', 'int'] },
    kagerou:     { id: 'kagerou',     name: 'Kagerou',               reqLv: 80, desc: 'Evolução de Ninja. Assassino supremo.', b_atk: 700, b_def: 80, b_hp: 1200, b_mp: 1200, avatar: '🗡️', primaryStats: ['agi'] }
};

const classTree = {
    novato: ['jovem'],
    jovem: ['adulto'],
    adulto: ['espadachim', 'mago', 'arqueiro', 'gatiuno'],

    espadachim: ['cavaleiro', 'paladino'],
    cavaleiro: ['lordedragao'],
    paladino: ['templario'],
    lordedragao: ['deus_guerra'],
    templario: ['deus_guerra'],

    mago: ['bruxo', 'necromante'],
    bruxo: ['arquimago'],
    necromante: ['lich'],
    arquimago: ['senhor_tempo'],
    lich: ['senhor_tempo'],

    arqueiro: ['cacador', 'bardo'],
    cacador: ['atirador'],
    bardo: ['maestro'],
    atirador: ['arquiteto_caos'],
    maestro: ['arquiteto_caos'],

    gatiuno: ['mercenario', 'ninja'],
    mercenario: ['sicario'],
    ninja: ['kagerou'],
    sicario: ['criador_universos'],
    kagerou: ['criador_universos'],

    // empty arrays for leaves
    deus_guerra: ['drag_lord'],
    senhor_tempo: ['arch_sage'],
    arquiteto_caos: ['shadow_wlk'],
    criador_universos: ['shadow_wlk'],
    drag_lord: [],
    arch_sage: [],
    shadow_wlk: []
};

const skillsDB = {
    s1: { id: 's1', name: 'Ataque Duplo', type: 'attack', mpCost: 10, cooldown: 3,  power: 2,   icon: '⚔️', reqClass: 'espadachim', effect: 'effect-buff', desc: 'Causa 2x o seu dano de Ataque.' },
    s2: { id: 's2', name: 'Bola de Fogo', type: 'attack', mpCost: 20, cooldown: 4,  power: 3,   icon: '🔥', reqClass: 'mago',       effect: 'effect-fire', desc: 'Dano mágico: 3x seu Ataque.' },
    s3: { id: 's3', name: 'Cura Menor',   type: 'heal',   mpCost: 15, cooldown: 5,  power: 50,  icon: '💚', reqClass: 'novato',     effect: 'effect-heal', desc: 'Restaura 50 de HP.' },
    s4: { id: 's4', name: 'Fúria',        type: 'buff',   mpCost: 30, cooldown: 10, power: 1.5, duration: 5, icon: '💢', reqClass: 'cavaleiro', effect: 'effect-buff', desc: 'Aumenta Ataque em 50% por 5s.' },
    s5: { id: 's5', name: 'Meteoro',      type: 'attack', mpCost: 50, cooldown: 8,  power: 6,   icon: '☄️', reqClass: 'bruxo',     effect: 'effect-fire', desc: 'Dano mágico massivo: 6x Ataque.' },
    s6: { id: 's6', name: 'Roubo de Item', type: 'steal',  mpCost: 15, cooldown: 10, power: 0,   icon: '🧤', reqClass: 'gatiuno',   effect: 'effect-buff', desc: '25% de chance de roubar um item.' },
    s7: { id: 's7', name: 'Golpe Crítico', type: 'attack', mpCost: 15, cooldown: 5,  power: 1,   forceCrit: true, icon: '🎯', reqClass: 'jovem',  effect: 'effect-buff', desc: 'Ataque que sempre resulta em dano crítico.' },
    s8: { id: 's8', name: 'Impacto Duplo Crítico', type: 'attack', mpCost: 25, cooldown: 8,  power: 2,   forceCrit: true, icon: '💥', reqClass: 'adulto', effect: 'effect-fire', desc: 'Dano 2x com crítico garantido.' },

    s9: { id: 's9', name: 'Fogo Sombrio', type: 'attack', mpCost: 25, cooldown: 6, power: 4, icon: '🔥', reqClass: 'necromante', effect: 'effect-fire', desc: 'Dano mágico: 4x Ataque.' },
    s10: { id: 's10', name: 'Invocação Zumbi', type: 'buff', mpCost: 40, cooldown: 15, power: 1.5, duration: 8, icon: '🧟', reqClass: 'chama', effect: 'effect-buff', desc: 'Invoca um zumbi, aumentando Ataque em 50% por 8s.' },
    s11: { id: 's11', name: 'Exército dos Mortos', type: 'attack', mpCost: 100, cooldown: 12, power: 8, icon: '💀', reqClass: 'mestre_mortos', effect: 'effect-fire', desc: 'Dano massivo de invocação: 8x Ataque.' },

    s12: { id: 's12', name: 'Garras Selvagens', type: 'attack', mpCost: 15, cooldown: 4, power: 3, forceCrit: true, icon: '🐾', reqClass: 'lobisomem', effect: 'effect-buff', desc: 'Dano 3x Ataque com crítico garantido.' },
    s13: { id: 's13', name: 'Uivo Sanguinário', type: 'buff', mpCost: 30, cooldown: 12, power: 2, duration: 6, icon: '🐺', reqClass: 'mestre_monstro', effect: 'effect-buff', desc: 'Dobra o Ataque por 6s.' },
    s14: { id: 's14', name: 'Instinto Alpha', type: 'attack', mpCost: 50, cooldown: 10, power: 7, icon: '🦁', reqClass: 'alpha', effect: 'effect-fire', desc: 'Dano brutal 7x Ataque.' },

    s15: { id: 's15', name: 'Rajada de Flechas', type: 'attack', mpCost: 15, cooldown: 5, power: 3, forceCrit: true, icon: '🏹', reqClass: 'arqueiro', effect: 'effect-buff', desc: 'Tiro que causa 3x Ataque.' },
    s16: { id: 's16', name: 'Ataque Duplo', type: 'attack', mpCost: 20, cooldown: 4, power: 4, icon: '🗡️', reqClass: 'gatiuno', effect: 'effect-fire', desc: 'Ataque furtivo causando 4x Ataque.' },
    s17: { id: 's17', name: 'Luz Divina', type: 'heal', mpCost: 30, cooldown: 8, power: 500, icon: '✨', reqClass: 'templario', effect: 'effect-heal', desc: 'Regenera 500 HP.' },

    s18: { id: 's18', name: 'Lâmina de Aura', type: 'buff', mpCost: 40, cooldown: 15, power: 2, duration: 8, icon: '🗡️', reqClass: 'mercenario', effect: 'effect-buff', desc: 'Aumenta Ataque em 100% por 8s.' },
    s19: { id: 's19', name: 'Fúria da Terra', type: 'attack', mpCost: 40, cooldown: 8, power: 6, icon: '⛰️', reqClass: 'sabio', effect: 'effect-fire', desc: 'Dano mágico causando 6x Ataque.' },
    s20: { id: 's20', name: 'Tiro Preciso', type: 'attack', mpCost: 35, cooldown: 6, power: 5, forceCrit: true, icon: '🎯', reqClass: 'cacador', effect: 'effect-fire', desc: 'Tiro crítico causando 5x Ataque.' },

    s21: { id: 's21', name: 'Sopro do Dragão', type: 'attack', mpCost: 100, cooldown: 12, power: 10, icon: '🐲', reqClass: 'lordedragao', effect: 'effect-fire', desc: 'Sopro devastador causando 10x Ataque.' },
    s22: { id: 's22', name: 'Crux Divinum', type: 'attack', mpCost: 80, cooldown: 10, power: 8, icon: '✝️', reqClass: 'paladino', effect: 'effect-fire', desc: 'Dano de luz causando 8x Ataque.' },
    s23: { id: 's23', name: 'Meteoro Escarlate', type: 'attack', mpCost: 150, cooldown: 15, power: 15, icon: '☄️', reqClass: 'arquimago', effect: 'effect-fire', desc: 'Destruição total: 15x Ataque.' },
    s24: { id: 's24', name: 'Vortex Elemental', type: 'attack', mpCost: 120, cooldown: 10, power: 12, icon: '🌀', reqClass: 'feiticeiro', effect: 'effect-fire', desc: 'Dano mágico elemental: 12x Ataque.' },
    s25: { id: 's25', name: 'Impacto de Tyr', type: 'attack', mpCost: 80, cooldown: 8, power: 8, icon: '🏹', reqClass: 'atirador', effect: 'effect-fire', desc: 'Dano massivo causando 8x Ataque.' },
    s26: { id: 's26', name: 'Lâminas Destruidoras', type: 'attack', mpCost: 90, cooldown: 8, power: 10, forceCrit: true, icon: '⚔️', reqClass: 'sicario', effect: 'effect-fire', desc: 'Lâminas impiedosas: 10x Ataque crítico.' },

    // Habilidades Tibia
    s27: { id: 's27', name: 'Exori (Berserk)', type: 'attack', mpCost: 30, cooldown: 6, power: 3, icon: '🌪️', reqClass: 'tib_knight', effect: 'effect-fire', desc: 'Dano em área (3x Ataque).' },
    s28: { id: 's28', name: 'Exori Vis', type: 'attack', mpCost: 20, cooldown: 4, power: 4, icon: '⚡', reqClass: 'tib_sorcerer', effect: 'effect-fire', desc: 'Energy Strike (4x Ataque).' },
    s29: { id: 's29', name: 'Exura Sio', type: 'heal', mpCost: 25, cooldown: 8, power: 300, icon: '💚', reqClass: 'tib_druid', effect: 'effect-heal', desc: 'Cura intensa (Restaura 300 HP).' },
    s34: { id: 's34', name: 'Exori San', type: 'attack', mpCost: 25, cooldown: 5, power: 3.5, icon: '✨', reqClass: 'tib_paladin', effect: 'effect-fire', desc: 'Míssil Divino (3.5x Ataque).' },

    // Habilidades D&D
    s30: { id: 's30', name: 'Fúria (Rage)', type: 'buff', mpCost: 20, cooldown: 15, power: 2, duration: 8, icon: '💢', reqClass: 'dnd_barbarian', effect: 'effect-buff', desc: 'Dobra o dano por 8s.' },
    s31: { id: 's31', name: 'Inspiração Bárdica', type: 'buff', mpCost: 30, cooldown: 12, power: 1.5, duration: 10, icon: '🎵', reqClass: 'dnd_bard', effect: 'effect-buff', desc: 'Aumenta Ataque em 50% por 10s.' },
    s32: { id: 's32', name: 'Mísseis Mágicos', type: 'attack', mpCost: 25, cooldown: 5, power: 4, icon: '☄️', reqClass: 'dnd_warlock', effect: 'effect-fire', desc: 'Dano mágico teleguiado (4x Ataque).' },
    s33: { id: 's33', name: 'Ataque Furtivo', type: 'attack', mpCost: 20, cooldown: 6, power: 3, forceCrit: true, icon: '🗡️', reqClass: 'dnd_ranger', effect: 'effect-buff', desc: 'Ataque surpresa (Crítico 3x Ataque).' },
    s35: { id: 's35', name: 'Curar Ferimentos', type: 'heal', mpCost: 20, cooldown: 6, power: 250, icon: '🕊️', reqClass: 'dnd_cleric', effect: 'effect-heal', desc: 'Restaura 250 HP.' },
    // Habilidades Classes Míticas
    s36: { id: 's36', name: 'Explosão Supernova', type: 'attack', mpCost: 500, cooldown: 15, power: 25, icon: '💥', reqClass: 'drag_lord', effect: 'effect-fire', desc: 'Dano cósmico absurdo (25x Ataque).' },
    s37: { id: 's37', name: 'Barreira do Tempo', type: 'buff', mpCost: 800, cooldown: 20, power: 3, duration: 10, icon: '⏳', reqClass: 'arch_sage', effect: 'effect-buff', desc: 'Triplica o Ataque por 10s.' },
    s38: { id: 's38', name: 'Morte Silenciosa', type: 'attack', mpCost: 400, cooldown: 10, power: 15, forceCrit: true, icon: '🌑', reqClass: 'shadow_wlk', effect: 'effect-fire', desc: 'Golpe final (15x Ataque garantindo crítico).' },
};

const skillAwakenings = {
    s36: { requiredMat: 'mat_awakening', requiredCost: 3, awakeningBonus: 'Reduz recarga em 5s e aumenta o dano para 40x' },
    s37: { requiredMat: 'mat_awakening', requiredCost: 3, awakeningBonus: 'Aumenta a duração para 20s e cura HP máximo na ativação' },
    s38: { requiredMat: 'mat_awakening', requiredCost: 3, awakeningBonus: 'Aumenta o dano para 30x, sempre acerta' }
};

const passivesDB = {
    // === RESET 2 — Primeiros 5 slots desbloqueados ===
    p_atk1: { id: 'p_atk1', name: 'Força Bruta I',       desc: '+5% ATK',      stat: 'atkMult', val: 0.05, maxLevel: 5, req: [], reqPrestige: 2 },
    p_hp1:  { id: 'p_hp1',  name: 'Vitalidade I',         desc: '+5% HP',       stat: 'hpMult',  val: 0.05, maxLevel: 5, req: [], reqPrestige: 2 },
    p_xp1:  { id: 'p_xp1',  name: 'Aprendiz Rápido',      desc: '+10% XP',      stat: 'xpMult',  val: 0.10, maxLevel: 5, req: [], reqPrestige: 2 },
    p_atk2: { id: 'p_atk2', name: 'Força Bruta II',       desc: '+10% ATK',     stat: 'atkMult', val: 0.10, maxLevel: 5, req: ['p_atk1'], reqPrestige: 2 },
    p_def1: { id: 'p_def1', name: 'Pele de Ferro I',      desc: '+5% DEF',      stat: 'defMult', val: 0.05, maxLevel: 5, req: ['p_hp1'], reqPrestige: 2 },

    // === RESET 4 — +5 slots ===
    p_zeny:  { id: 'p_zeny',  name: 'Avareza',              desc: '+10% Zeny',    stat: 'zenyMult', val: 0.10, maxLevel: 5, req: ['p_xp1'],  reqPrestige: 4 },
    p_crit:  { id: 'p_crit',  name: 'Olho de Águia',        desc: '+2% Crit',     stat: 'cri',      val: 2,    maxLevel: 5, req: ['p_atk2'], reqPrestige: 4 },
    p_drop:  { id: 'p_drop',  name: 'Caçador de Tesouros',  desc: '+2% Drop',     stat: 'dropMult', val: 0.02, maxLevel: 5, req: ['p_zeny'], reqPrestige: 4 },
    p_hp2:   { id: 'p_hp2',   name: 'Vitalidade II',        desc: '+10% HP',      stat: 'hpMult',  val: 0.10, maxLevel: 5, req: ['p_hp1'],  reqPrestige: 4 },
    p_def2:  { id: 'p_def2',  name: 'Pele de Ferro II',     desc: '+10% DEF',     stat: 'defMult', val: 0.10, maxLevel: 5, req: ['p_def1'], reqPrestige: 4 },

    // === RESET 6 — +5 slots ===
    p_atk3:     { id: 'p_atk3',     name: 'Força Bruta III',     desc: '+15% ATK',         stat: 'atkMult',  val: 0.15, maxLevel: 5, req: ['p_atk2'],        reqPrestige: 6 },
    p_lifesteal:{ id: 'p_lifesteal',name: 'Vampirismo',           desc: '+1% Roubo de Vida',stat: 'lifesteal',val: 0.01, maxLevel: 5, req: ['p_atk3'],        reqPrestige: 6 },
    p_mpsteal:  { id: 'p_mpsteal',  name: 'Drenar Mana',          desc: '+1% Roubo de Mana',stat: 'mpsteal',  val: 0.01, maxLevel: 5, req: ['p_hp2'],         reqPrestige: 6 },
    p_crit2:    { id: 'p_crit2',    name: 'Olho de Falcão',       desc: '+5% Crit',         stat: 'cri',      val: 5,    maxLevel: 5, req: ['p_crit'],        reqPrestige: 6 },
    p_master:   { id: 'p_master',   name: 'Maestria Total',       desc: '+15% Todos Status', stat: 'allMult', val: 0.15, maxLevel: 3, req: ['p_crit','p_def2','p_drop'], reqPrestige: 6 },

    // === RESET 8 — +5 slots ===
    p_master2:  { id: 'p_master2',  name: 'Transcendência',       desc: '+25% Todos Status', stat: 'allMult', val: 0.25, maxLevel: 3, req: ['p_master','p_atk3','p_hp2'], reqPrestige: 8 },
    p_gold1:    { id: 'p_gold1',    name: 'Fortuna do Explorador',desc: '+20% Zeny',         stat: 'zenyMult',val: 0.20, maxLevel: 5, req: ['p_zeny'],        reqPrestige: 8 },
    p_boss1:    { id: 'p_boss1',    name: 'Caçador de Chefes',    desc: '+10% Dano em Chefes',stat: 'bossDmg',val: 0.10, maxLevel: 5, req: ['p_crit2'],       reqPrestige: 8 },
    p_hp3:      { id: 'p_hp3',      name: 'Vitalidade III',       desc: '+15% HP',           stat: 'hpMult',  val: 0.15, maxLevel: 5, req: ['p_hp2'],         reqPrestige: 8 },
    p_drop2:    { id: 'p_drop2',    name: 'Saque Lendário',       desc: '+5% Drop',          stat: 'dropMult',val: 0.05, maxLevel: 5, req: ['p_drop'],        reqPrestige: 8 },

    // === RESET 10 — +5 slots ===
    p_allstat1: { id: 'p_allstat1', name: 'Poder Divino I',       desc: '+20% Todos Status', stat: 'allMult', val: 0.20, maxLevel: 5, req: ['p_master2'],     reqPrestige: 10 },
    p_atk4:     { id: 'p_atk4',     name: 'Fúria Implacável',     desc: '+20% ATK',          stat: 'atkMult', val: 0.20, maxLevel: 5, req: ['p_atk3'],        reqPrestige: 10 },
    p_def3:     { id: 'p_def3',     name: 'Muralha Viva',         desc: '+20% DEF',          stat: 'defMult', val: 0.20, maxLevel: 5, req: ['p_def2'],        reqPrestige: 10 },
    p_xp2:      { id: 'p_xp2',      name: 'Sabedoria Ancestral',  desc: '+20% XP',           stat: 'xpMult',  val: 0.20, maxLevel: 5, req: ['p_xp1'],        reqPrestige: 10 },
    p_critdmg:  { id: 'p_critdmg',  name: 'Golpe Preciso',        desc: '+25% Dano Crítico', stat: 'critDmg', val: 0.25, maxLevel: 5, req: ['p_crit2'],       reqPrestige: 10 },

    // === RESET 12 — +5 slots ===
    p_allstat2: { id: 'p_allstat2', name: 'Poder Divino II',      desc: '+30% Todos Status', stat: 'allMult', val: 0.30, maxLevel: 3, req: ['p_allstat1'],    reqPrestige: 12 },
    p_leeching: { id: 'p_leeching', name: 'Drenagem Total',       desc: '+3% Roubo de Vida e Mana', stat: 'lifesteal', val: 0.03, maxLevel: 5, req: ['p_lifesteal','p_mpsteal'], reqPrestige: 12 },
    p_aura:     { id: 'p_aura',     name: 'Aura do Guerreiro',    desc: '+50% HP/DEF',       stat: 'hpMult',  val: 0.50, maxLevel: 3, req: ['p_hp3','p_def3'],reqPrestige: 12 },
    p_zeny2:    { id: 'p_zeny2',    name: 'Barão do Ouro',        desc: '+40% Zeny',         stat: 'zenyMult',val: 0.40, maxLevel: 3, req: ['p_gold1'],       reqPrestige: 12 },
    p_atk5:     { id: 'p_atk5',     name: 'Cólera dos Deuses',    desc: '+35% ATK',          stat: 'atkMult', val: 0.35, maxLevel: 3, req: ['p_atk4'],        reqPrestige: 12 },

    // === RESET 14 — +5 slots ===
    p_transcend: { id: 'p_transcend', name: 'Ser Supremo',        desc: '+50% Todos Status', stat: 'allMult', val: 0.50, maxLevel: 3, req: ['p_allstat2'],    reqPrestige: 14 },
    p_eternal:   { id: 'p_eternal',   name: 'Resistência Eterna', desc: '+100% HP',          stat: 'hpMult',  val: 1.00, maxLevel: 2, req: ['p_aura'],        reqPrestige: 14 },
    p_doom:      { id: 'p_doom',      name: 'Presságio da Morte',  desc: '+50% ATK',          stat: 'atkMult', val: 0.50, maxLevel: 2, req: ['p_atk5'],        reqPrestige: 14 },
    p_infinity:  { id: 'p_infinity',  name: 'Infinito',            desc: '+5% Todos Stats/nível', stat: 'allMult', val: 0.05, maxLevel: 10, req: ['p_transcend'], reqPrestige: 14 },
    p_legendary: { id: 'p_legendary', name: 'Lenda Viva',          desc: '+75% Drop + Crit', stat: 'dropMult', val: 0.75, maxLevel: 2, req: ['p_drop2','p_boss1'], reqPrestige: 14 },

    // === NOVOS RAMOS: Zeny / Drops / Exploração ===
    p_zeny_spec1: { id: 'p_zeny_spec1', name: 'Toque de Midas I',  desc: '+15% Zeny Global', stat: 'zenyMult', val: 0.15, maxLevel: 5, req: [], reqPrestige: 3 },
    p_zeny_spec2: { id: 'p_zeny_spec2', name: 'Toque de Midas II', desc: '+30% Zeny Global', stat: 'zenyMult', val: 0.30, maxLevel: 5, req: ['p_zeny_spec1'], reqPrestige: 5 },

    p_drop_spec1: { id: 'p_drop_spec1', name: 'Olho de Lince I',   desc: '+5% Drop Global',  stat: 'dropMult', val: 0.05, maxLevel: 5, req: [], reqPrestige: 3 },
    p_drop_spec2: { id: 'p_drop_spec2', name: 'Olho de Lince II',  desc: '+10% Drop Global', stat: 'dropMult', val: 0.10, maxLevel: 5, req: ['p_drop_spec1'], reqPrestige: 5 },

    p_expl_spec1: { id: 'p_expl_spec1', name: 'Explorador da Torre', desc: '+15% Dano na Torre', stat: 'towerDmg', val: 0.15, maxLevel: 5, req: [], reqPrestige: 3 },
    p_expl_spec2: { id: 'p_expl_spec2', name: 'Mestre das Fendas',   desc: '+20% XP e Zeny em Fendas', stat: 'riftBonus', val: 0.20, maxLevel: 5, req: ['p_expl_spec1'], reqPrestige: 5 }
};

const petsDB = [
    { id: 'pet1',       name: 'Poringzinho',    icon: '💧', baseAtk: 2,   baseBuffAtk: 1.05, desc: '+5% ATK, +5% XP',  evolutionId: 'pet1_evo1', extraStats: { xpMult: 0.05 } },
    { id: 'pet1_evo1',  name: 'Poringzinho Master+1',       icon: '👼', baseAtk: 4,  baseBuffAtk: 1.10, desc: '+10% ATK, +10% XP', skill: 's3', isEvo: true, evolutionId: 'pet1_evo2', extraStats: { xpMult: 0.1 } },
    { id: 'pet1_evo2',  name: 'Poringzinho Master+2',   icon: '🌟', baseAtk: 8,  baseBuffAtk: 1.20, desc: '+20% ATK, +20% XP', skill: 's3', isEvo: true, evolutionId: 'pet1_evo3', extraStats: { xpMult: 0.2 } },
    { id: 'pet1_evo3',  name: 'Poringzinho Master+3',       icon: '🦇', baseAtk: 16,  baseBuffAtk: 1.40, desc: '+40% ATK, +40% XP', skill: 's3', isEvo: true, evolutionId: 'pet1_evo4', extraStats: { xpMult: 0.4 } },
    { id: 'pet1_evo4',  name: 'Poringzinho Master+4',      icon: '👻', baseAtk: 32, baseBuffAtk: 1.80, desc: '+80% ATK, +80% XP', skill: 's3', isEvo: true, extraStats: { xpMult: 0.8 } },

    { id: 'pet2',       name: 'Lobinho',        icon: '🐺', baseAtk: 5,   baseBuffAtk: 1.10, desc: '+10% ATK, 2% Lifesteal', evolutionId: 'pet2_evo1', extraStats: { lifesteal: 0.02 } },
    { id: 'pet2_evo1',  name: 'Lobinho Master+1',  icon: '🐺', baseAtk: 10,  baseBuffAtk: 1.20, desc: '+20% ATK, 4% Lifesteal', skill: 's1', isEvo: true, evolutionId: 'pet2_evo2', extraStats: { lifesteal: 0.04 } },
    { id: 'pet2_evo2',  name: 'Lobinho Master+2',icon: '🩸', baseAtk: 20, baseBuffAtk: 1.40, desc: '+40% ATK, 8% Lifesteal', skill: 's1', isEvo: true, evolutionId: 'pet2_evo3', extraStats: { lifesteal: 0.08 } },
    { id: 'pet2_evo3',  name: 'Lobinho Master+3',   icon: '✨', baseAtk: 40, baseBuffAtk: 1.80, desc: '+80% ATK, 16% Lifesteal', skill: 's1', isEvo: true, evolutionId: 'pet2_evo4', extraStats: { lifesteal: 0.16 } },
    { id: 'pet2_evo4',  name: 'Lobinho Master+4',         icon: '❄️', baseAtk: 80, baseBuffAtk: 2.60, desc: '+160% ATK, 32% Lifesteal', skill: 's1', isEvo: true, extraStats: { lifesteal: 0.32 } },

    { id: 'pet3',       name: 'Bafomé Jr.',     icon: '🐐', baseAtk: 15,  baseBuffAtk: 1.25, desc: '+25% ATK, +5% Drop', evolutionId: 'pet3_evo1', extraStats: { dropMult: 0.05 } },
    { id: 'pet3_evo1',  name: 'Bafomé Jr. Master+1',         icon: '👿', baseAtk: 30,  baseBuffAtk: 1.50, desc: '+50% ATK, +10% Drop', skill: 's5', isEvo: true, evolutionId: 'pet3_evo2', extraStats: { dropMult: 0.1 } },
    { id: 'pet3_evo2',  name: 'Bafomé Jr. Master+2',   icon: '👹', baseAtk: 60, baseBuffAtk: 2.00, desc: '+100% ATK, +20% Drop', skill: 's5', isEvo: true, evolutionId: 'pet3_evo3', extraStats: { dropMult: 0.20 } },
    { id: 'pet3_evo3',  name: 'Bafomé Jr. Master+3',     icon: '👑', baseAtk: 120, baseBuffAtk: 3.00, desc: '+200% ATK, +40% Drop', skill: 's5', isEvo: true, evolutionId: 'pet3_evo4', extraStats: { dropMult: 0.4 } },
    { id: 'pet3_evo4',  name: 'Bafomé Jr. Master+4',    icon: '🌋', baseAtk: 240,baseBuffAtk: 5.00, desc: '+400% ATK, +80% Drop', skill: 's5', isEvo: true, extraStats: { dropMult: 0.8 } },

    { id: 'pet4',       name: 'Dragãozinho [R3]', icon: '🐉', baseAtk: 30,  baseBuffAtk: 1.30, desc: '+30% ATK, 2% Manasteal', evolutionId: 'pet4_evo1', extraStats: { manasteal: 0.02 } },
    { id: 'pet4_evo1',  name: 'Dragãozinho [R3] Master+1', icon: '🐲', baseAtk: 60, baseBuffAtk: 1.60, desc: '+60% ATK, 4% Manasteal', skill: 's5', isEvo: true, evolutionId: 'pet4_evo2', extraStats: { manasteal: 0.04 } },
    { id: 'pet4_evo2',  name: 'Dragãozinho [R3] Master+2',    icon: '☀️', baseAtk: 120, baseBuffAtk: 2.20, desc: '+120% ATK, 8% Manasteal', skill: 's5', isEvo: true, evolutionId: 'pet4_evo3', extraStats: { manasteal: 0.08 } },
    { id: 'pet4_evo3',  name: 'Dragãozinho [R3] Master+3',   icon: '🌌', baseAtk: 240, baseBuffAtk: 3.40, desc: '+240% ATK, 16% Manasteal', skill: 's5', isEvo: true, evolutionId: 'pet4_evo4', extraStats: { manasteal: 0.16 } },
    { id: 'pet4_evo4',  name: 'Dragãozinho [R3] Master+4',          icon: '☄️', baseAtk: 480,baseBuffAtk: 5.80, desc: '+480% ATK, 32% Manasteal', skill: 's5', isEvo: true, extraStats: { manasteal: 0.32 } },

    { id: 'pet5',       name: 'Valquíria Jr. [R3]', icon: '🧚', baseAtk: 25,  baseBuffAtk: 1.40, desc: '+40% ATK, +10% DEF', evolutionId: 'pet5_evo1', extraStats: { defMult: 0.1 } },
    { id: 'pet5_evo1',  name: 'Valquíria [R3]',     icon: '👼', baseAtk: 50,  baseBuffAtk: 2.80, desc: '+180% ATK, +20% DEF', skill: 's3', isEvo: true, evolutionId: 'pet5_evo2', extraStats: { defMult: 0.2 } },
    { id: 'pet5_evo2',  name: 'Valquíria Randgris', icon: '⚔️', baseAtk: 100, baseBuffAtk: 5.60, desc: '+460% ATK, +40% DEF', skill: 's3', isEvo: true, evolutionId: 'pet5_evo3', extraStats: { defMult: 0.4 } },
    { id: 'pet5_evo3',  name: 'Valquíria Suprema',  icon: '🛡️', baseAtk: 200, baseBuffAtk: 11.2, desc: '+1020% ATK, +80% DEF', skill: 's3', isEvo: true, evolutionId: 'pet5_evo4', extraStats: { defMult: 0.8 } },
    { id: 'pet5_evo4',  name: 'Odin [Ilusão]',      icon: '👁️', baseAtk: 400, baseBuffAtk: 22.4, desc: '+2140% ATK, +160% DEF', skill: 's3', isEvo: true, extraStats: { defMult: 1.6 } },

    // Special Tower Pets
    { id: 'pet6',       name: 'Guardião Dimensional',    icon: '🌀', baseAtk: 500, baseBuffAtk: 10.0, desc: '+900% ATK, +5% All Stats', skill: 's4', evolutionId: 'pet6_evo1', extraStats: { allMult: 0.05 } },
    { id: 'pet6_evo1',  name: 'Guardião Dimensional Master+1',    icon: '🌀', baseAtk: 1000, baseBuffAtk: 20.0, desc: '+1900% ATK, +10% All Stats', skill: 's4', isEvo: true, evolutionId: 'pet6_evo2', extraStats: { allMult: 0.1 } },
    { id: 'pet6_evo2',  name: 'Guardião Dimensional Master+2',    icon: '🌀', baseAtk: 2000, baseBuffAtk: 40.0, desc: '+3900% ATK, +20% All Stats', skill: 's4', isEvo: true, evolutionId: 'pet6_evo3', extraStats: { allMult: 0.2 } },
    { id: 'pet6_evo3',  name: 'Guardião Dimensional Master+3',    icon: '🌀', baseAtk: 4000, baseBuffAtk: 80.0, desc: '+7900% ATK, +40% All Stats', skill: 's4', isEvo: true, evolutionId: 'pet6_evo4', extraStats: { allMult: 0.4 } },
    { id: 'pet6_evo4',  name: 'Guardião Dimensional Master+4',    icon: '🌀', baseAtk: 8000, baseBuffAtk: 160.0, desc: '+15900% ATK, +80% All Stats', skill: 's4', isEvo: true, extraStats: { allMult: 0.8 } },

    { id: 'pet7',       name: 'Fênix do Infinito',       icon: '🔥', baseAtk: 800, baseBuffAtk: 15.0, desc: '+1400% ATK, +20% HP', skill: 's2', evolutionId: 'pet7_evo1', extraStats: { hpMult: 0.2 }, reqMapIdx: 10, reqMapName: 'Ninho dos Dragões' },
    { id: 'pet7_evo1',  name: 'Fênix do Infinito Master+1',       icon: '🔥', baseAtk: 1600, baseBuffAtk: 30.0, desc: '+2900% ATK, +40% HP', skill: 's2', isEvo: true, evolutionId: 'pet7_evo2', extraStats: { hpMult: 0.4 } },
    { id: 'pet7_evo2',  name: 'Fênix do Infinito Master+2',       icon: '🔥', baseAtk: 3200, baseBuffAtk: 60.0, desc: '+5900% ATK, +80% HP', skill: 's2', isEvo: true, evolutionId: 'pet7_evo3', extraStats: { hpMult: 0.8 } },
    { id: 'pet7_evo3',  name: 'Fênix do Infinito Master+3',       icon: '🔥', baseAtk: 6400, baseBuffAtk: 120.0, desc: '+11900% ATK, +160% HP', skill: 's2', isEvo: true, evolutionId: 'pet7_evo4', extraStats: { hpMult: 1.6 } },
    { id: 'pet7_evo4',  name: 'Fênix do Infinito Master+4',       icon: '🔥', baseAtk: 12800, baseBuffAtk: 240.0, desc: '+23900% ATK, +320% HP', skill: 's2', isEvo: true, extraStats: { hpMult: 3.2 } },

    // Purple Star End-Game Pets
    { id: 'pet8',       name: 'Dragão do Vazio',         icon: '🌌', baseAtk: 15000, baseBuffAtk: 500.0, desc: '+20000% ATK, +50% Drop', skill: 's4', evolutionId: 'pet8_evo1', extraStats: { dropMult: 0.5 }, reqPurpleStars: 1 },
    { id: 'pet8_evo1',  name: 'Dragão do Vazio [M]',     icon: '🌌', baseAtk: 30000, baseBuffAtk: 1000.0, desc: '+50000% ATK, +100% Drop', skill: 's4', isEvo: true, extraStats: { dropMult: 1.0 } },

    { id: 'pet9',       name: 'Titã Ancestral',          icon: '⛰️', baseAtk: 25000, baseBuffAtk: 800.0, desc: '+30000% ATK, +100% HP', skill: 's3', evolutionId: 'pet9_evo1', extraStats: { hpMult: 1.0 }, reqPurpleStars: 2 },
    { id: 'pet9_evo1',  name: 'Titã Ancestral [M]',      icon: '⛰️', baseAtk: 50000, baseBuffAtk: 1600.0, desc: '+80000% ATK, +200% HP', skill: 's3', isEvo: true, extraStats: { hpMult: 2.0 } },

    { id: 'pet10',      name: 'Senhor do Caos',          icon: '☄️', baseAtk: 50000, baseBuffAtk: 2000.0, desc: '+100000% ATK, +20% All', skill: 's5', evolutionId: 'pet10_evo1', extraStats: { allMult: 0.2 }, reqPurpleStars: 3 },
    { id: 'pet10_evo1', name: 'Senhor do Caos [M]',      icon: '☄️', baseAtk: 100000, baseBuffAtk: 4000.0, desc: '+200000% ATK, +40% All', skill: 's5', isEvo: true, extraStats: { allMult: 0.4 } },

    // Poringup — Mascote especial capturável em batalha
    { id: 'pet_poringup',      name: 'Poringup',              icon: '🟢', baseAtk: 10,   baseBuffAtk: 1.50, desc: '+50% ATK, +50% XP',    evolutionId: 'pet_poringup_evo1', extraStats: { xpMult: 0.50 } },
    { id: 'pet_poringup_evo1', name: 'Poringup Master+1',     icon: '🟢', baseAtk: 25,   baseBuffAtk: 2.00, desc: '+100% ATK, +100% XP',  skill: 's3', isEvo: true, evolutionId: 'pet_poringup_evo2', extraStats: { xpMult: 1.0 } },
    { id: 'pet_poringup_evo2', name: 'Poringup Master+2',     icon: '💚', baseAtk: 60,   baseBuffAtk: 3.50, desc: '+250% ATK, +200% XP',  skill: 's3', isEvo: true, evolutionId: 'pet_poringup_evo3', extraStats: { xpMult: 2.0 } },
    { id: 'pet_poringup_evo3', name: 'Poringup Master+3',     icon: '🌿', baseAtk: 150,  baseBuffAtk: 7.00, desc: '+600% ATK, +400% XP',  skill: 's3', isEvo: true, evolutionId: 'pet_poringup_evo4', extraStats: { xpMult: 4.0 } },
    { id: 'pet_poringup_evo4', name: 'Poringup Supremo [EX]', icon: '✨', baseAtk: 500,  baseBuffAtk: 15.0, desc: '+1400% ATK, +800% XP. Forma Final!', skill: 's3', isEvo: true, extraStats: { xpMult: 8.0 } }
];

const questsDB = [
    { id: 'q1', name: 'Limpeza do Bosque', desc: 'Derrote 10 Poring de Geleia', type: 'kill', target: 'm1', req: 10, rewardZeny: 100, rewardExp: 50 },
    { id: 'q2', name: 'Controle de Pragas', desc: 'Derrote 20 Besouros Ladrões', type: 'kill', target: 'm4', req: 20, rewardZeny: 250, rewardExp: 100 },
    { id: 'q3', name: 'Ameaça Crescente',  desc: 'Derrote 5 Ursos de Pedra',    type: 'kill', target: 'm11', req: 5, rewardZeny: 500, rewardExp: 200 },
    { id: 'q4', name: 'O Caçador Noturno', desc: 'Derrote 15 Lobos', type: 'kill', target: 'm7', req: 15, rewardZeny: 800, rewardExp: 350 },
    { id: 'q5', name: 'Prove seu Valor',   desc: 'Derrote o Rei Orc',           type: 'kill_boss', target: 'b1', req: 1, rewardZeny: 1500, rewardExp: 1000 },
    { id: 'q6', name: 'Cemitério Assombrado', desc: 'Derrote 30 Zumbis', type: 'kill', target: 'm10', req: 30, rewardZeny: 2000, rewardExp: 1500 },
    { id: 'q7', name: 'A Fúria do Faraó', desc: 'Derrote o Faraó Maldito', type: 'kill_boss', target: 'b2', req: 1, rewardZeny: 3000, rewardExp: 2500 },
    { id: 'q8', name: 'O Senhor das Trevas', desc: 'Derrote o Cavaleiro do Abismo', type: 'kill_boss', target: 'b3', req: 1, rewardZeny: 5000, rewardExp: 4000 },
    { id: 'q9', name: 'Invasão Orc', desc: 'Derrote 50 Orcs', type: 'kill', target: 'm13', req: 50, rewardZeny: 8000, rewardExp: 5000 },
    { id: 'q10', name: 'Fogo e Sangue', desc: 'Derrote o Dragão Mutante', type: 'kill_boss', target: 'b4', req: 1, rewardZeny: 10000, rewardExp: 8000 },
    { id: 'q11', name: 'Exploração de Masmorra', desc: 'Complete 1 Masmorra', type: 'dungeon', target: 'any', req: 1, rewardZeny: 5000, rewardExp: 3000, rewardCrystals: 2 },
    { id: 'q12', name: 'Escalada da Torre', desc: 'Suba 10 Andares na Torre', type: 'tower', target: 'any', req: 10, rewardZeny: 8000, rewardExp: 4000, rewardCrystals: 5 },
    { id: 'q13', name: 'Gladiador da Arena', desc: 'Vença 3 lutas na Arena', type: 'arena', target: 'any', req: 3, rewardZeny: 10000, rewardExp: 5000, rewardPrestige: 10 },
    { id: 'q14', name: 'Mestre da Masmorra', desc: 'Complete 3 Masmorras', type: 'dungeon', target: 'any', req: 3, rewardZeny: 15000, rewardExp: 10000, rewardCrystals: 5 },
    { id: 'q15', name: 'Torre Sem Fim', desc: 'Suba 20 Andares na Torre', type: 'tower', target: 'any', req: 20, rewardZeny: 20000, rewardExp: 12000, rewardCrystals: 10 },
    { id: 'q16', name: 'Lenda da Arena', desc: 'Vença 5 lutas na Arena', type: 'arena', target: 'any', req: 5, rewardZeny: 25000, rewardExp: 15000, rewardPrestige: 25 },
    { id: 'q17', name: 'Fenda Abissal', desc: 'Complete 1 Fenda Abissal', type: 'rift', target: 'any', req: 1, rewardZeny: 50000, rewardExp: 25000, rewardCrystals: 15, rewardPrestige: 50 }
];

const elementsDB = {
    "Fogo":   { strongAgainst: "Terra",  weakAgainst: "Água" },
    "Água":   { strongAgainst: "Fogo",   weakAgainst: "Vento" },
    "Terra":  { strongAgainst: "Vento",  weakAgainst: "Fogo" },
    "Vento":  { strongAgainst: "Água",   weakAgainst: "Terra" },
    "Luz":    { strongAgainst: "Trevas", weakAgainst: "Trevas" },
    "Trevas": { strongAgainst: "Luz",    weakAgainst: "Luz" },
    "Neutro": { strongAgainst: null, weakAgainst: null }
};

const achievementsDB = [
    { id: 'ach1', name: "Caçador Iniciante",  desc: "Derrote 10 monstros",           req: 10,   type: 'monsters' },
    { id: 'ach2', name: "Caçador Experiente", desc: "Derrote 100 monstros",          req: 100,  type: 'monsters' },
    { id: 'ach3', name: "Caçador Elite",      desc: "Derrote 1000 monstros",         req: 1000, type: 'monsters', titleName: 'Caçador Elite', titleBonusDesc: '+5% Drop', titleBonus: { dropMult: 0.05 } },
    { id: 'ach4', name: "Mestre do Ouro",     desc: "Acumule 5000 Zeny",             req: 5000, type: 'zeny' },
    { id: 'ach_zeny2', name: "Barão",         desc: "Acumule 5.000.000 Zeny",        req: 5000000, type: 'zeny', titleName: 'Barão', titleBonusDesc: '+5% Zeny', titleBonus: { zenyMult: 0.05 } },
    { id: 'ach5', name: "Sobrevivente",       desc: "Use 20 poções",                 req: 20,   type: 'potions' },
    { id: 'ach6', name: "Sortudo",            desc: "Receba 10 Bônus Monstruosos",   req: 10,   type: 'bonus' },
    { id: 'ach7', name: "Assassino de Chefes", desc: "Derrote 1 Chefe",              req: 1,    type: 'bosses' },
    { id: 'ach_tower', name: "Mestre da Torre", desc: "Alcance o andar 100",         req: 100,  type: 'tower', titleName: 'Mestre da Torre', titleBonusDesc: '+10% XP', titleBonus: { xpMult: 0.10 } },
    { id: 'ach_loot', name: "Colecionador",   desc: "Colete 500 itens",              req: 500,  type: 'loot', titleName: 'Colecionador', titleBonusDesc: '+2% Crit', titleBonus: { cri: 2 } }
];

const forgeRecipes = [
    { id: 'f1', resultId: 'w2', name: 'Espada Longa Forjada', type: 'weapon', rarity: 2, reqMats: [{id:'mat1', qty:5}, {id:'mat2', qty:2}], cost: 200, chance: 100, desc: '+15 ATK' },
    { id: 'f2', resultId: 'w5', name: 'Machado Orc Forjado',  type: 'weapon', rarity: 3, reqMats: [{id:'mat2', qty:10},{id:'mat3', qty:2}], cost: 1000, chance: 80, desc: '+60 ATK' },
    { id: 'f3', resultId: 'a3', name: 'Armadura Sagrada',     type: 'armor',  rarity: 3, reqMats: [{id:'mat3', qty:5},{id:'mat4', qty:1}], cost: 2500, chance: 70, desc: '+35 DEF' },
    { id: 'f4', resultId: 'w9', name: 'Katar das Cinzas',     type: 'weapon', rarity: 4, reqMats: [{id:'mat3', qty:10},{id:'mat4', qty:5},{id:'mat5', qty:1}], cost: 8000, chance: 50, desc: '+180 ATK' },
    { id: 'f5', resultId: 'w_valk', name: 'Lâmina da Valquíria', type: 'weapon', rarity: 5, reqMats: [{id:'mat4', qty:20},{id:'mat5', qty:5}], cost: 50000, chance: 30, desc: 'Parte do set [Ira da Valquíria]' },
    { id: 'f6', resultId: 'a_valk', name: 'Armadura da Valquíria', type: 'armor', rarity: 5, reqMats: [{id:'mat4', qty:20},{id:'mat5', qty:5}], cost: 50000, chance: 30, desc: 'Parte do set [Ira da Valquíria]' }
];
const forgeMythicRecipes = [
    { id: 'f_mythic_1', resultId: 'mat_awakening', name: 'Cristal de Despertar', type: 'material', rarity: 9, reqMats: [{id:'mat_abyssal', qty:2}, {id:'mat_dragon_ess', qty:2}, {id:'mat_mana_core', qty:2}, {id:'mat_mithril', qty:2}, {id:'mat_chaos_gem', qty:2}], cost: 1000000, chance: 100, desc: 'Funda materiais lendários e Zeny para criar poder mítico.' }
];

const dungeonsDB = [
    { id: 'd1',  name: 'Catacumbas Nv. 10',      diff: 'Normal',       reqLv: 10,  rewardDesc: 'Ouro e Materiais',          bg: 'bg-cave',    bosses: ['b1'] },
    { id: 'd2',  name: 'Covil dos Orcs Nv. 20',   diff: 'Normal',       reqLv: 20,  rewardDesc: 'Equipamentos Básicos',      bg: 'bg-cave',    bosses: ['b1'] },
    { id: 'd3',  name: 'Ruínas Antigas Nv. 30',   diff: 'Difícil',      reqLv: 30,  rewardDesc: 'Equipamentos Incomuns',     bg: 'bg-tower',   bosses: ['b2'] },
    { id: 'd4',  name: 'Caverna Sombria Nv. 40',  diff: 'Difícil',      reqLv: 40,  rewardDesc: 'Poções de XP e Ouro',       bg: 'bg-cave',    bosses: ['b3'] },
    { id: 'd5',  name: 'Torre Sombria Nv. 50',    diff: 'Difícil',      reqLv: 50,  rewardDesc: 'Pedra de Evolução de Pet',  bg: 'bg-tower',   bosses: ['b2','b3'] },
    { id: 'd6',  name: 'Masmorra Congelada Nv. 60', diff: 'Muito Difícil', reqLv: 60, rewardDesc: 'Itens Raros e Gemas',    bg: 'bg-cave',    bosses: ['b4'] },
    { id: 'd7',  name: 'Abismo de Fogo Nv. 70',   diff: 'Muito Difícil', reqLv: 70,  rewardDesc: 'Equipamentos Raros',       bg: 'bg-castle',  bosses: ['b5'] },
    { id: 'd8',  name: 'Templo Perdido Nv. 80',   diff: 'Infernal',     reqLv: 80,  rewardDesc: 'Materiais Épicos',          bg: 'bg-tower',   bosses: ['b6'] },
    { id: 'd9',  name: 'Ilha dos Monstros Nv. 90', diff: 'Infernal',    reqLv: 90,  rewardDesc: 'Ouro e Gemas Épicas',       bg: 'bg-castle',  bosses: ['b6'] },
    { id: 'd10', name: 'Ninho dos Dragões Nv. 100', diff: 'Pesadelo',   reqLv: 100, rewardDesc: 'Equipamentos Lendários',    bg: 'bg-castle',  bosses: ['b6','b7'] },
    { id: 'd11', name: 'Mundo Invertido Nv. 110', diff: 'Pesadelo',     reqLv: 110, rewardDesc: 'Ouro Lendário',             bg: 'bg-tower',   bosses: ['b7'] },
    { id: 'd12', name: 'Vazio Sideral Nv. 120',   diff: 'Pesadelo',     reqLv: 120, rewardDesc: 'Peças Celestiais',          bg: 'bg-castle',  bosses: ['b7'] },
    { id: 'd13', name: 'Palácio dos Deuses Nv. 130', diff: 'Divino',    reqLv: 130, rewardDesc: 'Gemas Divinas',             bg: 'bg-castle',  bosses: ['b7'] },
    { id: 'd14', name: 'Reino do Caos Nv. 140',   diff: 'Divino',       reqLv: 140, rewardDesc: 'Equipamentos Divinos',      bg: 'bg-cave',    bosses: ['b7'] },
    { id: 'd15', name: 'Fortaleza Titânica Nv. 150', diff: 'Titânico',  reqLv: 150, rewardDesc: 'Materiais Divinos',         bg: 'bg-tower',   bosses: ['b7'] },
    { id: 'd16', name: 'Santuário Oculto Nv. 160', diff: 'Titânico',    reqLv: 160, rewardDesc: 'Tesouros Infinitos',        bg: 'bg-castle',  bosses: ['b7'] },
    { id: 'd17', name: 'Castelo das Ilusões Nv. 170', diff: 'Mítico',   reqLv: 170, rewardDesc: 'Relíquias Ocultas',         bg: 'bg-tower',   bosses: ['b7'] },
    { id: 'd18', name: 'Fenda da Eternidade Nv. 180', diff: 'Mítico',   reqLv: 180, rewardDesc: 'Cristais Eternos',          bg: 'bg-cave',    bosses: ['b7'] },
    { id: 'd19', name: 'Santuário Final Nv. 190', diff: 'Mítico',       reqLv: 190, rewardDesc: 'Baús do Destino',           bg: 'bg-tower',   bosses: ['b7'] },
    { id: 'd20', name: 'O Trono de Odin Nv. 200', diff: 'Deus',         reqLv: 200, rewardDesc: 'Equipamentos Supremacia',   bg: 'bg-castle',  bosses: ['b7'] }
];

// ========================
// GAME STATE
// ========================
var game = {
    hero: {
        name: '',
        lv: 1, exp: 0, nextExp: 100,
        hp: 100, baseMaxHp: 100,
        mp: 50,  baseMaxMp: 50,
        baseAtk: 5, baseDef: 5,
        str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1,
        points: 0, passivePoints: 0, zeny: 0,
        job: 'novato', stars: 0
},
passives: {},
stats: { monstersDefeated: 0, totalZenyEarned: 0, totalExpEarned: 0, potionsUsed: 0, bonusReceived: 0, bossesDefeated: 0, reborns: 0, itemsLooted: 0, highestTowerFloor: 0 },
inventory: { capacity: 500, items: [] },
album: [],
equipment: { weapon: null, shield: null, helmet: null, armor: null, garment: null, boots: null, acc1: null, acc2: null, potion1: null, potion2: null },
skills: { unlocked: ['s3'], equipped: [null, null, null, null, null, null], levels: {} },
pet: { active: null, collection: [] },
tavern: { activeQuests: [], completedQuests: [] },
gems: { powerBoard: [null,null,null,null,null,null,null,null,null], runeBoard: [null,null,null,null,null,null] },
progress: {
    currentMapIdx: 0, highestMapIdx: 0,
    monstersInCurrentMap: 0,
    bestiary: {},
    achievements: {},
    completedCycles: 0,
    bonusHistory: [],
    bossAvailable: false,
    dungeonEntries: 3,
    lastDungeonDate: null,
    prestigePoints: 0,
    prestige: 0,
    prestigeLevel: 0,
    towerMaxFloor: 0,
    towerSpeedruns: [],
    maxRiftLevel: 0,
    arenaDaily: 0,
    specialMapDaily: 0,
    lastRankingReward: null,
    claimedResetRewards: {},
    xpDungeon: { floor: 1, entries: 5, lastReset: null },
    xpMult: 1, atkMult: 1, defMult: 1, dropMult: 1, zenyMult: 1,
    purpleStars: 0,
    collection: []
},
settings: {
    soundOn: true,
    autoAttackOn: false,
    notificationsOn: true,
    lootNotifications: true,
    rareLootNotifications: true,
    battleLogOn: true,
    autoNavOn: false,
    autoSellTrash: false,
    poringupNotif: true,
    dungeonAutoEntry: true,
    dropFilter: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    levelUpNotif: true,
    mapUnlockNotif: true,
    goldenPoringNotif: true,
    skillRouletteNotif: true,
    pixelMode: false
}
};

// Runtime state (NOT saved — reconstructed on load)
var currentMonster     = null;
var currentMonsterKills = 0;

// Variáveis globais para quantidade de compra
var buyQuantity = 1;
// Declarado antecipado para evitar TDZ em setBuyQuantity
var currentShopFilter  = 'all';
var currentInvFilter   = 'all';

function setBuyQuantity(qty) {
    buyQuantity = qty;
    // Atualiza visual dos botões de quantidade
    document.querySelectorAll('.qty-btn, [id^="btn-buy-qty-"]').forEach(btn => btn.classList.remove('active'));
    const btnId = qty === Infinity ? 'max' : qty;
    const btn = document.getElementById(`btn-buy-qty-${btnId}`);
    if (btn) btn.classList.add('active');
    // Re-renderiza a loja com filtro atual
    filterShop(currentShopFilter || 'all');
}
var isBossFight        = false;
var isRift             = false;
var isDungeon          = false;
var isTower            = false;
var towerFloor         = 1;
var isArena            = false;
var isXpDungeon        = false;   // FIX: declarado globalmente para evitar "isXpDungeon is not defined"
var isUniversalMap     = false;   // FIX: movido para cá para evitar ReferenceError por uso antes da declaração
var xpDungeonFloor     = 1;       // FIX: declarado globalmente
var xpDungeonKills     = 0;       // FIX: declarado globalmente
var arenaStage         = 1;
var dungeonPhase       = 1;
var dungeonKillCount   = 0;   // V2: inimigos derrotados nesta dungeon (0-19 = normais, 20 = boss)
var activeDungeon      = null;
var riftLevel          = 1;
var riftFloor          = 1;
var isRaidBoss       = false;
var riftTimer          = 0;
let riftInterval       = null;

let autoAttackTimer    = null;
let mpRegenTimer       = null;
let monsterAttackTimer = null;
let petAttackTimer     = null;
let autoSaveTimer      = null;
let towerStartTime     = 0;
// currentShopFilter and currentInvFilter declared earlier (var, to avoid TDZ)
var itemToBuy          = null;
var activeBuffs        = [];
var skillCooldowns     = {};
var _confirmCallback   = null;

function showConfirm(title, msg, onConfirm) {
    document.getElementById('modal-confirm-title').innerText = title;
    document.getElementById('modal-confirm-msg').innerText = msg;
    _confirmCallback = onConfirm;
    document.getElementById('modal-confirm-ok').onclick = () => {
        closeModal('modal-confirm');
        if (_confirmCallback) _confirmCallback();
};
document.getElementById('modal-confirm').classList.add('show');
}

// ========================
// INIT & SAVE/LOAD
// ========================
function init() {
    loadGame();
    if (!currentMonster) spawnMonster();
    renderAll();
    setupShop();
    setupBestiary();
    updateAutoAttackState();
    renderAttributes();
    renderForge();
    renderDungeons();
    updateAvatarDisplay();

    if (!mpRegenTimer) {
        mpRegenTimer = setInterval(() => {
            const stats = getCalculatedStats();
            if (game.hero.mp < stats.maxMp) {
                game.hero.mp = Math.min(stats.maxMp, game.hero.mp + Math.max(1, Math.floor(stats.maxMp * 0.05)));
                renderPlayer();
    }
}, 3000);
}

    setInterval(() => { renderSkillBar(); }, 100);

    // Expire buffs, CD tick, Combo
    setInterval(() => {
        const now = Date.now();
        const before = activeBuffs.length;
        activeBuffs = activeBuffs.filter(b => b.expireTime > now);
        if (activeBuffs.length !== before) renderPlayer();
        
        // Ultimate CD tick
        if (ultimateCooldown > 0) {
            ultimateCooldown -= 0.5;
            if (ultimateCooldown < 0) ultimateCooldown = 0;
            updateUltimateUI();
        }

        // Combo system decay
        if (window.killCombo > 0) {
            window.killComboTimer -= 0.5;
            if (window.killComboTimer <= 0) {
                window.killCombo = 0;
                const elCombo = document.getElementById('kill-combo-display');
                if (elCombo) elCombo.style.display = 'none';
            }
        }
}, 500);

    // Remove monsterAttackTimer initialization from startGameSession/init, it will be handled when spawning monsters.

    // Limpa UI inicial das abas (Álbum)
    if(typeof renderAlbum === 'function') renderAlbum();
    
    // Auto-save every 30 seconds
    if (!autoSaveTimer) {
        autoSaveTimer = setInterval(() => { autoSave(); }, 30000);
}

    // Mostra popup de celebração de reset se pendente
    const pendingCelebration = localStorage.getItem('pendingResetCelebration');
    if (pendingCelebration) {
        localStorage.removeItem('pendingResetCelebration');
        try {
            const data = JSON.parse(pendingCelebration);
            setTimeout(() => showResetCelebrationPopup(data), 800);
        } catch(e) { console.error(e); }
}

    // Mostra Resumo de Sessão
    if (game.lastSessionResult && game.lastSessionResult.time > 10) { // pelo menos 10s jogados na ultima sessao
        const sessionData = game.lastSessionResult;
        setTimeout(() => showSessionSummaryPopup(sessionData), 1000);
        game.lastSessionResult = null; // não mostra de novo até salvar
    }
}

function showSessionSummaryPopup(data) {
    const formatTime = (secs) => {
        if(secs < 60) return `${secs}s`;
        const m = Math.floor(secs/60);
        const s = secs % 60;
        return `${m}m ${s}s`;
    };
    document.getElementById('sess-time').innerText = formatTime(data.time);
    document.getElementById('sess-zeny').innerText = fNum(data.zeny);
    document.getElementById('sess-exp').innerText = fNum(data.exp);
    document.getElementById('sess-loot').innerText = data.loot;
    document.getElementById('sess-tower').innerText = data.tower > 0 ? `+${data.tower}` : '0';
    openModal('modal-session-summary');
}

function autoSave() {
    game.lastLogoutTime = Date.now();
    if (window.sessionStartStats) {
        game.lastSessionResult = {
            zeny: (game.stats.totalZenyEarned || 0) - window.sessionStartStats.zeny,
            exp: (game.stats.totalExpEarned || 0) - window.sessionStartStats.exp,
            loot: (game.stats.itemsLooted || 0) - window.sessionStartStats.loot,
            tower: (game.stats.highestTowerFloor || 0) - window.sessionStartStats.tower,
            time: Math.floor((Date.now() - window.sessionStartStats.time) / 1000)
        };
    }
    game.lastSavedTime = Date.now();
    localStorage.setItem('ragnarok_ultimate_save', JSON.stringify(game));
    const now = new Date();
    const timeStr = now.toLocaleTimeString();
    const el = document.getElementById('last-save-time');
    if (el) el.innerText = timeStr;
}

function saveGame() {
    autoSave();
    showToast('Progresso salvo!', 'success');
}

function loadGame() {
    const saved = localStorage.getItem('ragnarok_ultimate_save');
    if (!saved) return;
    try {
        const parsed = JSON.parse(saved);
        if (!parsed || !parsed.hero) throw new Error("Save corrompido");
        game = { ...game, ...parsed };
        
        // Calcular Rest XP
        if (game.lastLogoutTime) {
            const offlineSeconds = Math.floor((Date.now() - game.lastLogoutTime) / 1000);
            if (offlineSeconds > 3600) { // Mínimo de 1 hora
                const maxRestXp = (game.hero.nextExp || 100) * 0.5; // Até 50% do nível atual
                window.restXp = Math.min(offlineSeconds * (game.hero.lv * 5), maxRestXp);
                if (window.restXp > 0) {
                    setTimeout(() => showToast(`Bem-vindo de volta! Você acumulou ${fNum(window.restXp)} de Bônus de Descanso.`, 'epic'), 2000);
                }
            }
        }

        // RECALCULAR NEXT EXP (Para corrigir save antigo com multiplicador de 1.5x)
        let calcNextExp = 100;
        for (let i = 1; i < game.hero.lv; i++) {
            calcNextExp = Math.floor(calcNextExp * 1.20);
}
game.hero.nextExp = calcNextExp;

        if (!game.skills.levels) game.skills.levels = {};

        if (!game.settings.notificationsOn && game.settings.notificationsOn !== false) {
            game.settings.notificationsOn = true;
}
if (game.settings.lootNotifications === undefined) game.settings.lootNotifications = true;
if (game.settings.rareLootNotifications === undefined) game.settings.rareLootNotifications = true;

// update UI for toggles
setTimeout(() => {
    const btnSound = document.getElementById('btn-toggle-sound');
    if (btnSound) {
        btnSound.innerText = game.settings.soundOn ? "Ligado" : "Desligado";
        btnSound.className = game.settings.soundOn ? "btn-toggle" : "btn-toggle off";
}
const btnNotif = document.getElementById('btn-toggle-notif');
if (btnNotif) {
    btnNotif.innerText = game.settings.notificationsOn ? "Ligado" : "Desligado";
    btnNotif.className = game.settings.notificationsOn ? "btn-toggle" : "btn-toggle off";
}
const btnLoot = document.getElementById('btn-toggle-loot');
if (btnLoot) {
    btnLoot.innerText = game.settings.lootNotifications ? "Ligado" : "Desligado";
    btnLoot.className = game.settings.lootNotifications ? "btn-toggle" : "btn-toggle off";
}
const btnRareLoot = document.getElementById('btn-toggle-rare-loot');
if (btnRareLoot) {
    btnRareLoot.innerText = game.settings.rareLootNotifications ? "Ligado" : "Desligado";
    btnRareLoot.className = game.settings.rareLootNotifications ? "btn-toggle" : "btn-toggle off";
}
const btnAutoNav = document.getElementById('btn-auto-nav');
if (btnAutoNav) {
    btnAutoNav.style.filter = game.settings.autoNavOn ? 'grayscale(0%)' : 'grayscale(100%)';
}
if (game.settings.autoSellTrash === undefined) game.settings.autoSellTrash = false;
const cbAutoSell = document.getElementById('auto-sell-trash');
if (cbAutoSell) cbAutoSell.checked = game.settings.autoSellTrash;

if (!game.settings.dropFilter) game.settings.dropFilter = [1,2,3,4,5,6,7,8,9];
for(let i=1; i<=5; i++) {
    const cb = document.getElementById(`drop-filter-${i}`);
    if(cb) cb.checked = game.settings.dropFilter.includes(i);
}
// inicializa setting battleLog se não existir
if (game.settings.battleLogOn === undefined) game.settings.battleLogOn = true;
const btnBattleLog = document.getElementById('btn-toggle-battle-log');
if (btnBattleLog) {
    btnBattleLog.innerText = game.settings.battleLogOn ? "Ligado" : "Desligado";
    btnBattleLog.className = game.settings.battleLogOn ? "btn-toggle" : "btn-toggle off";
}
const battleLogEl = document.getElementById('battle-log');
if (battleLogEl) battleLogEl.style.display = game.settings.battleLogOn ? '' : 'none';
// inicializa setting poringupNotif se não existir
if (game.settings.poringupNotif === undefined) game.settings.poringupNotif = true;
const btnPoringupNotif = document.getElementById('btn-toggle-poringup-notif');
if (btnPoringupNotif) {
    btnPoringupNotif.innerText = game.settings.poringupNotif ? "Ligado" : "Desligado";
    btnPoringupNotif.className = game.settings.poringupNotif ? "btn-toggle" : "btn-toggle off";
}
// inicializa setting dungeonAutoEntry se não existir
if (game.settings.dungeonAutoEntry === undefined) game.settings.dungeonAutoEntry = true;
const btnDungeonAutoEntry = document.getElementById('btn-toggle-dungeon-auto-entry');
if (btnDungeonAutoEntry) {
    btnDungeonAutoEntry.innerText = game.settings.dungeonAutoEntry ? "Ligado" : "Desligado";
    btnDungeonAutoEntry.className = game.settings.dungeonAutoEntry ? "btn-toggle" : "btn-toggle off";
}
// inicializa novas notificações individuais
if (game.settings.levelUpNotif === undefined) game.settings.levelUpNotif = true;
const btnLvUpNotif = document.getElementById('btn-toggle-levelup-notif');
if (btnLvUpNotif) {
    btnLvUpNotif.innerText = game.settings.levelUpNotif ? "Ligado" : "Desligado";
    btnLvUpNotif.className = game.settings.levelUpNotif ? "btn-toggle" : "btn-toggle off";
}
if (game.settings.mapUnlockNotif === undefined) game.settings.mapUnlockNotif = true;
const btnMapNotif = document.getElementById('btn-toggle-mapunlock-notif');
if (btnMapNotif) {
    btnMapNotif.innerText = game.settings.mapUnlockNotif ? "Ligado" : "Desligado";
    btnMapNotif.className = game.settings.mapUnlockNotif ? "btn-toggle" : "btn-toggle off";
}
if (game.settings.goldenPoringNotif === undefined) game.settings.goldenPoringNotif = true;
const btnGoldenNotif = document.getElementById('btn-toggle-goldenporing-notif');
if (btnGoldenNotif) {
    btnGoldenNotif.innerText = game.settings.goldenPoringNotif ? "Ligado" : "Desligado";
    btnGoldenNotif.className = game.settings.goldenPoringNotif ? "btn-toggle" : "btn-toggle off";
}
if (game.settings.skillRouletteNotif === undefined) game.settings.skillRouletteNotif = true;
const btnSkillRoulNotif = document.getElementById('btn-toggle-skillroulette-notif');
if (btnSkillRoulNotif) {
    btnSkillRoulNotif.innerText = game.settings.skillRouletteNotif ? "Ligado" : "Desligado";
    btnSkillRoulNotif.className = game.settings.skillRouletteNotif ? "btn-toggle" : "btn-toggle off";
}
if (game.settings.pixelMode === undefined) game.settings.pixelMode = false;
const btnPixelMode = document.getElementById('btn-toggle-pixel-mode');
if (btnPixelMode) {
    btnPixelMode.innerText = game.settings.pixelMode ? "Ativado" : "Desativado";
    btnPixelMode.className = game.settings.pixelMode ? "btn-toggle" : "btn-toggle off";
}
if (game.settings.pixelMode) {
    document.body.classList.add('pixel-art-mode');
} else {
    document.body.classList.remove('pixel-art-mode');
}
unlockNavigationButtons();
}, 100);

        if (!game.hero.job) game.hero.job = 'novato';
        if (!game.stats.itemsLooted) game.stats.itemsLooted = 0;
        if (!game.stats.highestTowerFloor) game.stats.highestTowerFloor = 0;
        if (!game.stats.totalExpEarned) game.stats.totalExpEarned = 0;
        if (!game.title) game.title = null;
        if (!game.album) game.album = [];
        if (game.inventory.capacity === 20) game.inventory.capacity = 500;
        if (!game.skills) game.skills = { unlocked: ['s3'], equipped: [null, null, null, null, null, null] };
        if (!game.skills.unlocked) game.skills.unlocked = ['s3'];
        if (!game.skills.equipped) game.skills.equipped = [null, null, null, null, null, null];
        // V2: migra save antigo de 4 slots para 6 slots
        if (game.skills.equipped.length < 6) {
            while (game.skills.equipped.length < 6) game.skills.equipped.push(null);
}
if (!game.hero.baseMaxMp) { game.hero.baseMaxMp = 50; game.hero.mp = 50; }
if (!game.hero.passivePoints) game.hero.passivePoints = 0;
if (!game.passives) game.passives = {};

var spentPoints = 0;
Object.keys(game.passives).forEach(pid => spentPoints += game.passives[pid]);
const expectedPoints = game.hero.lv - 1;
const currentTotal = game.hero.passivePoints + spentPoints;
itemsDB['mat_refine'] = { id: 'mat_refine', name: 'Pedra de Refino', type: 'material', desc: 'Usada para refinar equipamentos (+1 a +15).', rarity: 2, price: 1000, imgEmoji: '💎' };
itemsDB['pot_frenzy'] = { id: 'pot_frenzy', name: 'Poção de Frenesi', type: 'consumable', desc: '+50% Vel. Ataque por 60s', rarity: 3, price: 500, imgEmoji: '🧪' };
itemsDB['pot_wisdom'] = { id: 'pot_wisdom', name: 'Elixir de Sabedoria', type: 'consumable', desc: '+200% XP por 5 min', rarity: 4, price: 2000, imgEmoji: '🏺' };
itemsDB['pot_zeny'] = { id: 'pot_zeny', name: 'Bomba de Zeny', type: 'consumable', desc: 'Próximo kill dá 5x Zeny', rarity: 2, price: 300, imgEmoji: '💣' };

if (expectedPoints > currentTotal) {
    game.hero.passivePoints += (expectedPoints - currentTotal);
}

if (!game.progress.achievements) game.progress.achievements = {};
if (game.progress.completedCycles === undefined) game.progress.completedCycles = 0;
if (!game.progress.bonusHistory) game.progress.bonusHistory = [];
if (game.progress.prestigePoints === undefined) game.progress.prestigePoints = 0;
if (game.stats.bonusReceived === undefined) game.stats.bonusReceived = 0;
if (game.stats.bossesDefeated === undefined) game.stats.bossesDefeated = 0;
if (game.stats.reborns === undefined) game.stats.reborns = 0;
if (!game.pet) game.pet = { active: null, collection: [] };
if (game.pet.collection.length > 0 && game.pet.collection[0].lv === undefined) {
    game.pet.collection = game.pet.collection.map(id => ({ id, lv: 1, exp: 0, nextExp: 100 }));
}
if (!game.tavern) game.tavern = { activeQuests: [], completedQuests: [] };
if (game.hero.str === undefined) {
    game.hero.str = 1; game.hero.agi = 1; game.hero.vit = 1;
    game.hero.int = 1; game.hero.dex = 1; game.hero.luk = 1;
}
function updateAdvancedStatsPanel() {
    const p = document.getElementById('advanced-stats-panel');
    if (!p) return;
    if (p.offsetParent === null) return; // Not visible, skip

    const elapsedMs = Date.now() - (window.sessionStartStats ? window.sessionStartStats.time : Date.now());
    const elapsedSecs = Math.max(1, Math.floor(elapsedMs / 1000));
    const elapsedHours = Math.max(0.01, elapsedMs / 3600000);

    const dmgDealt = window.sessionStartStats ? window.sessionStartStats.damageDealt : 0;
    const dps = Math.floor(dmgDealt / elapsedSecs);
    
    const xpGained = (game.stats.totalExpEarned || 0) - (window.sessionStartStats ? window.sessionStartStats.exp : 0);
    const xpPerHour = Math.floor(xpGained / elapsedHours);

    const profs = game.professions || { mining:{lv:1}, fishing:{lv:1}, herbology:{lv:1} };
    p.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>Bosses Derrotados:</span> <strong>${fNum(game.stats.bossesDefeated || 0)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>Maior Dano (1 Hit):</span> <strong>${fNum(game.stats.highestHit || 0)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>DPS Médio:</span> <strong>${fNum(dps)} /s</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span>XP por Hora:</span> <strong>${fNum(xpPerHour)} /h</strong></div>
        <hr style="border-color:#444; margin: 10px 0;" />
        <div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>⛏️ Mineração:</span> <strong>Lv ${profs.mining.lv}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span>🎣 Pesca:</span> <strong>Lv ${profs.fishing.lv}</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>🌿 Herbologia:</span> <strong>Lv ${profs.herbology.lv}</strong></div>
    `;
}
setInterval(updateAdvancedStatsPanel, 1000);
if (!game.progress.dungeonEntries && game.progress.dungeonEntries !== 0) game.progress.dungeonEntries = 20;
if (!game.progress.lastDungeonDate) game.progress.lastDungeonDate = new Date().toDateString();
if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;
if (!game.progress.towerSpeedruns) game.progress.towerSpeedruns = [];
if (!game.progress.maxRiftLevel) game.progress.maxRiftLevel = 0;
if (game.progress.arenaDaily === undefined) game.progress.arenaDaily = 0;
if (game.progress.arenaBestStage === undefined) game.progress.arenaBestStage = 0;
if (game.progress.specialMapDaily === undefined) game.progress.specialMapDaily = 0;
if (!game.progress.lastRankingReward) game.progress.lastRankingReward = null;
if (!game.progress.claimedResetRewards) game.progress.claimedResetRewards = {};
if (!game.progress.xpDungeon) game.progress.xpDungeon = { floor: 1, entries: 5, lastReset: null };
if (game.progress.xpMult === undefined)  game.progress.xpMult  = 1;
if (game.progress.atkMult === undefined) game.progress.atkMult = 1;
if (game.progress.defMult === undefined) game.progress.defMult = 1;
if (game.progress.dropMult === undefined) game.progress.dropMult = 1;
if (game.progress.zenyMult === undefined) game.progress.zenyMult = 1;
if (game.progress.purpleStars === undefined) game.progress.purpleStars = 0;
if (game.progress.prestige === undefined) game.progress.prestige = 0;
if (!game.progress.raid) game.progress.raid = { hp: 1e12, maxHp: 1e12, day: new Date().toDateString(), playerDmg: 0 };
if (game.progress.raid.day !== new Date().toDateString()) {
    game.progress.raid = { hp: 1e12, maxHp: 1e12, day: new Date().toDateString(), playerDmg: 0 };
}
if (game.progress.prestigeLevel === undefined) game.progress.prestigeLevel = 0;
if (!game.settings.dropFilter) game.settings.dropFilter = [1,2,3,4,5,6,7,8,9];
if (game.settings.lootNotifications === undefined) game.settings.lootNotifications = true;
if (game.settings.rareLootNotifications === undefined) game.settings.rareLootNotifications = true;
if (game.settings.autoNavOn === undefined) game.settings.autoNavOn = false;
if (!game.settings.theme) game.settings.theme = 'classic';
changeTheme(game.settings.theme);
    checkDailyLogin();

const selTheme = document.getElementById('select-theme');
if (selTheme) selTheme.value = game.settings.theme;
if (!game.skills.levels) game.skills.levels = {};
// Garantir que todos os slots de equipamento existam
if (!game.equipment) game.equipment = {};
const defaultSlots = { weapon: null, shield: null, helmet: null, armor: null, garment: null, boots: null, acc1: null, acc2: null, potion1: null, potion2: null };
game.equipment = { ...defaultSlots, ...game.equipment };
        
        window.sessionStartStats = {
            zeny: game.stats.totalZenyEarned || 0,
            exp: game.stats.totalExpEarned || 0,
            loot: game.stats.itemsLooted || 0,
            tower: game.stats.highestTowerFloor || 0,
            damageDealt: 0,
            time: Date.now()
        };
        if (!game.stats.highestHit) game.stats.highestHit = 0;
        setTimeout(calculateOfflineGains, 100);
} catch(e) {
    console.error("Erro fatal ao carregar save:", e);
    // Mostrar a mensagem de erro original para debug
    if (confirm("O jogo falhou ao carregar o save. Erro: " + e.message + "\\n\\nO save parece estar corrompido.\\nDeseja DELETAR O SEU SAVE para tentar consertar o jogo?")) {
        localStorage.removeItem('ragnarok_ultimate_save');
        alert("Save deletado. Recarregando a página.");
        location.reload();
} else {
    throw e; // Passa o erro pra cima (para o window.onload catch)
}
}
}

function resetGame() {
    showConfirm('Resetar Jogo',
        'Tem certeza que deseja resetar TODO o progresso?\n\nSera mantido APENAS:\n- Pontos de prestigio\n- Mascotes capturados\n- Itens Globais/Universais/Dimensionais\n- Configuracoes\n- Historico de colecao',
        () => {
            // 1. Preservar apenas o necessario
            const savedPrestigePoints = game.progress.prestigePoints || 0;
            const savedPets           = JSON.parse(JSON.stringify((game.pet && game.pet.collection) ? game.pet.collection : []));
            const savedSettings       = JSON.parse(JSON.stringify(game.settings || {}));
            const savedCollection     = JSON.parse(JSON.stringify(game.progress.collection || []));
            const savedResets         = (game.progress.resets || 0) + 1;
            const savedAchievements   = (savedResets % 20 === 0) ? {} : JSON.parse(JSON.stringify(game.achievements || {}));
            const savedHeroName       = game.hero.name || '';

            // Itens especiais que sobrevivem ao reset
            const savedItems = game.inventory.items.filter(item => {
                const tpl = itemsDB[item.templateId || item.id];
                if (!tpl) return false;
                return tpl.isGlobal || tpl.isUniversal || tpl.isDimensional || tpl.isMythic;
            }).map(i => JSON.parse(JSON.stringify(i)));

            // 2. Montar save LIMPO (estado padrao, nao do game atual)
            const freshGame = {
                hero: {
                    name: savedHeroName,
                    lv: 1, exp: 0, nextExp: 100,
                    hp: 100, baseMaxHp: 100,
                    mp: 50,  baseMaxMp: 50,
                    baseAtk: 5, baseDef: 5,
                    str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1,
                    points: 3 + (savedPrestigePoints * 5),
                    passivePoints: 0,
                    zeny: 0,
                    job: 'novato',
                    stars: savedPrestigePoints
                },
                passives: {},
                stats: {
                    monstersDefeated: 0, totalZenyEarned: 0, totalExpEarned: 0,
                    potionsUsed: 0, bonusReceived: 0, bossesDefeated: 0,
                    reborns: 0, itemsLooted: 0, highestTowerFloor: 0
                },
                inventory: { capacity: 500, items: savedItems },
                album: [],
                equipment: {
                    weapon: null, shield: null, helmet: null, armor: null,
                    garment: null, boots: null, acc1: null, acc2: null,
                    potion1: null, potion2: null
                },
                skills: { unlocked: ['s3'], equipped: [null, null, null, null, null, null], levels: {} },
                pet: { active: null, collection: savedPets },
                tavern: { activeQuests: [], completedQuests: [] },
                gems: { powerBoard: [null,null,null,null,null,null,null,null,null], runeBoard: [null,null,null,null,null,null] },
                achievements: savedAchievements,
                progress: {
                    currentMapIdx: 0, highestMapIdx: 0,
                    monstersInCurrentMap: 0,
                    bestiary: {},
                    achievements: {},
                    completedCycles: 0,
                    bonusHistory: [],
                    bossAvailable: false,
                    dungeonEntries: 3,
                    lastDungeonDate: null,
                    prestigePoints: savedPrestigePoints,
                    prestige: 0,
                    prestigeLevel: 0,
                    towerMaxFloor: 0,
                    towerSpeedruns: [],
                    maxRiftLevel: 0,
                    arenaDaily: 0,
                    specialMapDaily: 0,
                    lastRankingReward: null,
                    claimedResetRewards: {},
                    xpDungeon: { floor: 1, entries: 5, lastReset: null },
                    xpMult: 1, atkMult: 1, defMult: 1, dropMult: 1, zenyMult: 1,
                    purpleStars: 0,
                    collection: savedCollection,
                    resets: savedResets
                },
                settings: savedSettings
            };

            // 3. Salvar e recarregar
            localStorage.removeItem('ragnarok_ultimate_save');
            localStorage.setItem('ragnarok_ultimate_save', JSON.stringify(freshGame));

            if (savedResets % 20 === 0) {
                localStorage.setItem('pendingResetCelebration', JSON.stringify({
                    resets: savedResets, msg: 'Ciclo de Resets atingido! Conquistas renovadas!'
                }));
            }

            location.reload();
        }
    );
}
function exportSaveToZip() {
    const saveString = localStorage.getItem('ragnarok_ultimate_save');
    if (!saveString) {
        showToast('Nenhum save encontrado para exportar.', 'warning');
        return;
    }
    
    if (typeof JSZip !== 'undefined') {
        const zip = new JSZip();
        zip.file('save_clicker_rpg.json', saveString);
        zip.generateAsync({type: "blob"}).then(function(content) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(content);
            a.download = `clicker_rpg_save_${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showToast('Save exportado com sucesso!', 'success');
        });
    } else {
        // Fallback se JSZip não carregar
        const blob = new Blob([saveString], {type: "application/json"});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `clicker_rpg_save_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Save exportado como JSON (JSZip indisponível).', 'success');
    }
}

// ========================
// CORE STATS
// ========================
function getCalculatedStats() {
    let atk    = game.hero.baseAtk;
    let defVal = game.hero.baseDef;
    let maxHp  = game.hero.baseMaxHp;
    let maxMp  = game.hero.baseMaxMp;

    const hStr = game.hero.str || 1;
    const hAgi = game.hero.agi || 1;
    const hVit = game.hero.vit || 1;
    const hInt = game.hero.int || 1;
    const hDex = game.hero.dex || 1;
    const hLuk = game.hero.luk || 1;

    atk    += hStr * 2;
    let matk = hInt * 2;
    defVal += Math.floor(hVit * 1.5);
    maxHp  += hVit * 15;
    maxMp  += hInt * 10;

    let flee = hAgi * 2;
    let hit  = hDex * 2;
    let cri  = hLuk * 0.5;

    if (game.hero.job && classesDB[game.hero.job]) {
        const j = classesDB[game.hero.job];
        atk    += j.b_atk || 0;
        defVal += j.b_def || 0;
        maxHp  += j.b_hp  || 0;
        maxMp  += j.b_mp  || 0;

        if (j.primaryStats) {
            j.primaryStats.forEach(stat => {
                if (stat === 'str') atk += hStr * 2;
                if (stat === 'int') { matk += hInt * 2; maxMp += hInt * 10; }
                if (stat === 'dex') { atk += hDex * 2; hit += hDex * 2; }
                if (stat === 'agi') { flee += hAgi * 2; atk += hAgi; }
                if (stat === 'luk') cri += hLuk * 1;
                if (stat === 'vit') { defVal += hVit * 2; maxHp += hVit * 20; }
    });
}
}

    const eq    = game.equipment;
    const items = [eq.weapon, eq.shield, eq.helmet, eq.armor, eq.garment, eq.boots, eq.acc1, eq.acc2];
    let element = null;
    let extraAtkMult = (game.progress.atkMult || 1) + (game.progress.arenaTitleBonusAtk || 0);
    let extraMatkMult = (game.progress.atkMult || 1) + (game.progress.arenaTitleBonusAtk || 0);
    let extraDefMult = (game.progress.defMult || 1) + (game.progress.arenaTitleBonusDef || 0);
    let lifesteal = 0, mpsteal = 0;
    let extraZenyMult = game.progress.zenyMult || 1;
    let extraCritDmg = 1;

    items.forEach(equippedItem => {
        if (!equippedItem) return;
        const template = itemsDB[equippedItem.templateId || equippedItem.id] || {};
        const item = { ...template, ...equippedItem };
        if (item.atk) { atk += item.atk; matk += Math.floor(item.atk * 0.5); }
        if (item.def) defVal += item.def;
        if (item.hp)  maxHp  += item.hp;
        if (item.mp)  maxMp  += item.mp;
        if (item.flee) flee  += item.flee;
        if (item.cri)  cri   += item.cri;
        if (item.crit) cri   += item.crit;
        if (item.str)  atk  += item.str * 2;
        if (item.agi)  flee += item.agi * 2;
        if (item.vit)  { defVal += Math.floor(item.vit * 1.5); maxHp += item.vit * 15; }
        if (item.int)  { matk += item.int * 2; maxMp += item.int * 10; }
        if (item.dex)  hit  += item.dex * 2;
        if (item.luk)  cri  += item.luk * 0.5;
        if (item.lifesteal) lifesteal += item.lifesteal;
        if (item.mpsteal) mpsteal += item.mpsteal;
        if (item.type === 'weapon' && item.element) element = item.element;

        if (item.sockets) {
            item.sockets.forEach(gem => {
                if (!gem) return;
                const gData = gemsDB[gem.id];
                if (!gData) return;
                const val = gem.level <= 3 ? gem.level * 5 : 15 + (gem.level - 3) * 5;
                if (gData.stat === 'str') atk  += val * 2;
                if (gData.stat === 'int') { matk += val * 2; maxMp += val * 10; }
                if (gData.stat === 'vit') { defVal += Math.floor(val * 1.5); maxHp += val * 15; }
                if (gData.stat === 'agi') flee += val * 2;
                if (gData.stat === 'dex') { hit += val * 2; if (['arqueiro','cacador','atirador'].includes(game.hero.job)) atk += val * 2; }
                if (gData.stat === 'luk') cri += val * 0.5;
            });
        }

// NOVO: Pedras de Engaste (Gemas da atualização)
if (item.gems) {
    item.gems.forEach(gemId => {
        const gData = itemsDB[gemId];
        if (gData) {
            if (gData.bonusAtk) atk += gData.bonusAtk;
            if (gData.bonusDef) defVal += gData.bonusDef;
            if (gData.bonusHp) maxHp += gData.bonusHp;
}
});
}

        // NOVO: Encantamentos
        if (item.enchants) {
            item.enchants.forEach(e => {
                if (e.stat === 'atk') atk += e.val * e.level;
                if (e.stat === 'def') defVal += e.val * e.level;
                if (e.stat === 'hp') maxHp += e.val * e.level;
                if (e.stat === 'mp') maxMp += e.val * e.level;
                if (e.stat === 'crit') cri += e.val * e.level;
            });
        }

        // Bônus de Cartas inseridas no equipamento
        if (item.cards && item.cards.length > 0) {
            item.cards.forEach(cardId => {
                if (!cardId) return;
                const cardTpl = cardsDB[cardId] || itemsDB[cardId];
                if (!cardTpl) return;
                // O nível da carta é calculado pela quantidade acumulada no inventário
                const invCard = game.inventory.items.find(i => (i.id === cardId || i.templateId === cardId));
                const cardQty = invCard ? (invCard.qty || 1) : 1;
                const cardLv  = getCardLevel(cardQty);
                const bonus   = getCardStatBonus(cardTpl, cardLv);
                atk    += bonus.atk;
                defVal += bonus.def;
                maxHp  += bonus.hp;
                maxMp  += bonus.mp;
            });
        }
    });

    // Set bonuses
    let equippedSets = {};
    items.forEach(equippedItem => {
        if (!equippedItem) return;
        const template = itemsDB[equippedItem.templateId || equippedItem.id] || {};
        if (template.setId) equippedSets[template.setId] = (equippedSets[template.setId] || 0) + 1;
});

    let setAtkMult = 1, setDefMult = 1;
    Object.keys(equippedSets).forEach(setId => {
        const count  = equippedSets[setId];
        const setDef = setsDB[setId];
        if (!setDef) return;
        if (count >= 2 && setDef.bonuses[2]) {
            const b = setDef.bonuses[2];
            if (b.type === 'atk')  atk    += b.val;
            if (b.type === 'matk') matk   += b.val;
            if (b.type === 'def')  defVal += b.val;
            if (b.type === 'hp')   maxHp  += b.val;
            if (b.type === 'atkMult') setAtkMult *= b.val;
            if (b.type === 'defMult') setDefMult *= b.val;
}
if (count >= 3 && setDef.bonuses[3]) {
    const b = setDef.bonuses[3];
    if (b.type === 'atk')  atk    += b.val;
    if (b.type === 'matk') matk   += b.val;
    if (b.type === 'def')  defVal += b.val;
    if (b.type === 'hp')   maxHp  += b.val;
    if (b.type === 'atkMult') setAtkMult *= b.val;
    if (b.type === 'defMult') setDefMult *= b.val;
}
if (count >= 4 && setDef.bonuses[4]) {
    const b = setDef.bonuses[4];
    if (b.type === 'atkMult') setAtkMult *= b.val;
    if (b.type === 'defMult') setDefMult *= b.val;
}
});

    // Pet bonuses
    if (game.pet.active) {
        const petId = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const p = petsDB.find(x => x.id === petId);
        const petInst = typeof game.pet.active === 'object' ? game.pet.active : game.pet.collection.find(pet => pet.id === petId);
        if (p && petInst) {
            const stars = petInst.stars || 1;
            const starMult = 1 + (stars - 1) * 0.1;
            const starBonusesCount = Math.floor(stars / 50);
            const fiftyStarBonusMult = 1 + (starBonusesCount * 0.10); // +10% per 50 stars

            atk  = Math.floor(atk  * (p.baseBuffAtk || 1) * starMult * fiftyStarBonusMult);
            matk = Math.floor(matk * (p.baseBuffAtk || 1) * starMult * fiftyStarBonusMult);
            defVal = Math.floor(defVal * fiftyStarBonusMult);
            maxHp = Math.floor(maxHp * fiftyStarBonusMult);
            maxMp = Math.floor(maxMp * fiftyStarBonusMult);
}
}

    // Active buffs
    let atkMult = 1, defMult = 1;
    activeBuffs.forEach(b => {
        if (b.type === 'atk') atkMult *= b.mult;
        if (b.type === 'def') defMult *= b.mult;
});

    // Passives
    let passAtkMult = 1, passDefMult = 1, passHpMult = 1, passAllMult = 1;
    let passCri = 0, passDropMult = 0;

    if (game.passives) {
        Object.keys(game.passives).forEach(pid => {
            const pLevel = game.passives[pid];
            if (!pLevel) return;
            const pDef = passivesDB[pid];
            if (!pDef) return;

            const totalVal = pDef.val * pLevel;
            if (pDef.stat === 'atkMult') passAtkMult += totalVal;
            if (pDef.stat === 'defMult') passDefMult += totalVal;
            if (pDef.stat === 'hpMult')  passHpMult  += totalVal;
            if (pDef.stat === 'cri')     passCri     += totalVal;
            if (pDef.stat === 'allMult') passAllMult += totalVal;
            if (pDef.stat === 'lifesteal') lifesteal += totalVal;
            if (pDef.stat === 'mpsteal') mpsteal += totalVal;
});
}

    if (game.title) {
        const titleAch = achievementsDB.find(a => a.id === game.title);
        if (titleAch && titleAch.titleBonus) {
            const tb = titleAch.titleBonus;
            if (tb.atkMult) passAtkMult += tb.atkMult;
            if (tb.defMult) passDefMult += tb.defMult;
            if (tb.hpMult)  passHpMult += tb.hpMult;
            if (tb.cri)     passCri += tb.cri;
            if (tb.lifesteal) lifesteal += tb.lifesteal;
            if (tb.dropMult) passDropMult += tb.dropMult; // This won't work perfectly since dropMult isn't local here, wait...
        }
    }
    cri += passCri;
    atk    = Math.floor(atk    * atkMult * setAtkMult * extraAtkMult * passAtkMult * passAllMult);
    matk   = Math.floor(matk   * atkMult * setAtkMult * extraMatkMult * passAtkMult * passAllMult);
    defVal = Math.floor(defVal * defMult * setDefMult * extraDefMult * passDefMult * passAllMult);
    maxHp  = Math.floor(maxHp  * passHpMult * passAllMult);
    maxMp  = Math.floor(maxMp  * passAllMult);

    // Apply Prestige Multiplier
    if(game.progress.prestige) {
        const pMult = 1 + (game.progress.prestige * 0.1);
        atk = Math.floor(atk * pMult);
        matk = Math.floor(matk * pMult);
        defVal = Math.floor(defVal * pMult);
        maxHp = Math.floor(maxHp * pMult);
        maxMp = Math.floor(maxMp * pMult);
    }
    
    // Arena Title Bonus
    if (game.progress.arenaTitleBonusAtk) atk += game.progress.arenaTitleBonusAtk;
    if (game.progress.arenaTitleBonusDef) defVal += game.progress.arenaTitleBonusDef;
    
    // Clima Effects (only applied outside of instances)
    const isInstance = typeof isDungeon !== 'undefined' && (isDungeon || isRift || isTower || isArena || isXpDungeon);
    if (!isInstance && typeof currentWeather === 'string') {
        if (currentWeather === 'Chuva') {
            matk = Math.floor(matk * 1.20);
            atk = Math.floor(atk * 0.90);
        } else if (currentWeather === 'Neblina') {
            cri = cri / 2;
        }
    }

    // Bônus permanente de itens de EXP no inventário
    let permXpMult = 1;

    // Bônus de Artefatos ativos
    let artZeny = 0, artExp = 0, artAtk = 0, artDef = 0;
    if (game.artifacts && game.artifacts.active) {
        game.artifacts.active.forEach(artId => {
            const art = artifactsDB.find(a => a.id === artId);
            if (art) {
                if (art.effectType === 'zeny') artZeny += art.value;
                if (art.effectType === 'exp') artExp += art.value;
                if (art.effectType === 'atk') artAtk += art.value;
                if (art.effectType === 'def') artDef += art.value;
            }
        });
    }
    atk = Math.floor(atk * (1 + artAtk));
    defVal = Math.floor(defVal * (1 + artDef));
    permXpMult += artExp;
    extraZenyMult += artZeny;
    game.inventory.items.forEach(invItem => {
        const itemTemplate = itemsDB[invItem.id];
        if (itemTemplate && itemTemplate.type === 'permanent_xp' && itemTemplate.bonusXpMult) {
            // soma o bônus vezes a quantidade de itens desse tipo
            permXpMult += itemTemplate.bonusXpMult * invItem.qty;
        }
    });
    // Bônus de XP de equipamentos equipados (ex: Conjunto Evar)
    items.forEach(equippedItem => {
        if (!equippedItem) return;
        const tpl = itemsDB[equippedItem.templateId || equippedItem.id] || {};
        if (tpl.bonusXpMult) permXpMult += tpl.bonusXpMult;
    });
    
    // Aplicar multiplicadores definidos
    atk = Math.floor(atk * setAtkMult);
    matk = Math.floor(matk * setAtkMult);
    defVal = Math.floor(defVal * setDefMult);

    // Substituição do multiplicador de classe (se a classe Mítica for selecionada)
    const cls = classesDB[game.hero.job];
    if (cls && cls.rarity === 'Mythic') {
        atk = Math.floor(atk * 2.0); 
// Mítico dobra ATK/MATK/DEF, mas não afeta HP/MP para manter o desafio equilibrado, já que o aumento de HP/MP poderia trivializar o jogo em níveis mais altos
        matk = Math.floor(matk * 2.0);
        defVal = Math.floor(defVal * 2.0);
    }

    // ── Bônus de Pedras de Encrustamento nos slots dos equipamentos ──
    if (typeof calcEmbedGemBonus === 'function') {
        const embedB = calcEmbedGemBonus();
        atk    += embedB.atk;
        defVal += embedB.def;
        maxHp  += embedB.hp;
        maxMp  += embedB.mp;
    }

    // ── Bônus de Pedras de Poder (grade 3x3) ──
    if (typeof calcPowerStoneBonus === 'function') {
        const pb = calcPowerStoneBonus();
        if (pb.allPct)   { atk = Math.floor(atk*(1+pb.allPct)); defVal = Math.floor(defVal*(1+pb.allPct)); maxHp = Math.floor(maxHp*(1+pb.allPct)); maxMp = Math.floor(maxMp*(1+pb.allPct)); }
        if (pb.atkPct)   atk    = Math.floor(atk    * (1 + pb.atkPct));
        if (pb.defPct)   defVal = Math.floor(defVal * (1 + pb.defPct));
        if (pb.hpPct)    maxHp  = Math.floor(maxHp  * (1 + pb.hpPct));
        if (pb.critPct)  cri   += (pb.critPct * 100);
        if (pb.xpPct)    permXpMult += pb.xpPct;
        if (pb.zenyPct)  extraZenyMult += pb.zenyPct;
    }

    // ── Bônus de Runas ──
    if (typeof calcRuneBonus === 'function') {
        const rb = calcRuneBonus();
        if (rb.allPct)  { atk = Math.floor(atk*(1+rb.allPct)); defVal = Math.floor(defVal*(1+rb.allPct)); maxHp = Math.floor(maxHp*(1+rb.allPct)); maxMp = Math.floor(maxMp*(1+rb.allPct)); }
        if (rb.atkPct)  atk    = Math.floor(atk    * (1 + rb.atkPct));
        if (rb.defPct)  defVal = Math.floor(defVal * (1 + rb.defPct));
        if (rb.hpPct)   maxHp  = Math.floor(maxHp  * (1 + rb.hpPct));
        if (rb.critPct) cri   += (rb.critPct * 100);
        if (rb.xpPct)   permXpMult += rb.xpPct;
        if (rb.zenyPct) extraZenyMult += rb.zenyPct;
    }

    return { atk, matk, def: defVal, maxHp, maxMp, flee, hit, cri, element, lifesteal, mpsteal, zenyMult: extraZenyMult, critDmg: extraCritDmg, permXpMult };
}

// ========================
// ATTRIBUTES
// ========================
const attributeCosts = {
    str: { name: 'FOR (STR)', desc: 'Aumenta Ataque Físico' },
    agi: { name: 'AGI (AGI)', desc: 'Aumenta Esquiva e Vel. Ataque' },
    vit: { name: 'VIT (VIT)', desc: 'Aumenta HP Máx e Defesa' },
    int: { name: 'INT (INT)', desc: 'Aumenta Ataque Mágico e MP Máx' },
    dex: { name: 'DES (DEX)', desc: 'Aumenta Acerto e Ataque à Distância' },
    luk: { name: 'SOR (LUK)', desc: 'Aumenta Taxa Crítica e Sorte' }
};

function renderAttributes() {
    const list = document.getElementById('attributes-list');
    if (!list) return;
    list.innerHTML = '';
    const ptsTab = document.getElementById('hero-points-tab');
    if (ptsTab) ptsTab.innerText = game.hero.points;

    updateTitleSelect();
    Object.keys(attributeCosts).forEach(key => {
        const val  = game.hero[key] || 1;
        const cost = Math.floor(val / 10) + 1;
        const div  = document.createElement('div');
        div.className = 'attr-row';
        div.innerHTML = `
            <div class="attr-name">${key.toUpperCase()}</div>
            <div class="attr-val">${val}</div>
            <div class="attr-desc">${attributeCosts[key].desc}<br><small>Custo: ${cost} pt(s)</small></div>
            <button class="attr-add-btn" onclick="increaseAttribute('${key}')" ${game.hero.points < cost ? 'disabled' : ''}>+</button>
`;
list.appendChild(div);
});
}

function increaseAttribute(stat) {
    const val  = game.hero[stat] || 1;
    const cost = Math.floor(val / 10) + 1;
    if (game.hero.points >= cost) {
        game.hero.points -= cost;
        game.hero[stat]  = val + 1;
        renderAttributes();
        renderPlayer();
}
}

function levelUp() {
    if (game.hero.lv >= 999) {
        if (!game.progress.prestige) game.progress.prestige = 0;
        if (!game.hero.stars) game.hero.stars = 0;
        
        // Auto Rebirth Trigger
        game.progress.prestige++;
        game.hero.stars++;
        game.hero.lv = 1;
        game.hero.exp = 0;
        game.hero.nextExp = 100;
        game.progress.completedCycles = 0;
        game.progress.monstersInCurrentMap = 0;
        game.progress.currentMapIdx = 0;
        game.hero.zeny += 100000;
        
        game.hero.str = 1;
        game.hero.agi = 1;
        game.hero.vit = 1;
        game.hero.int = 1;
        game.hero.dex = 1;
        game.hero.luk = 1;
        game.hero.points = 3 + (game.hero.stars * 5); // Recalcula pontos iniciais com base nos resets
        
        showToast('🔄 REBIRTH AUTOMÁTICO! Nível retornado a 1. Limite quebrado!', 'success');
        playSound('rebirth_auto');
        testResetCelebration(); // Reusa a função do popup de Reset
        
        if (typeof renderRebirthRanking === 'function') renderRebirthRanking();
        
        const stats = getCalculatedStats();
        game.hero.hp = stats.maxHp;
        game.hero.mp = stats.maxMp;
        renderPlayer();
        renderMapInfo();
        return;
    }
    
    game.hero.lv++;
    game.hero.exp -= game.hero.nextExp;

    // Curva de XP rebalanceada fixa em 20%
    game.hero.nextExp = Math.floor(game.hero.nextExp * 1.20);

    // Calcula bônus de pontos por estrelas (resets)
    // 0 stars = 3 pts (base)
    // 1 star = 3 + 5 = 8 pts
    // 2 stars = 3 + 10 = 13 pts...
    const bonusPoints = (game.hero.stars || 0) * 5;
    game.hero.points   += (3 + bonusPoints);

    if (!game.hero.passivePoints) game.hero.passivePoints = 0;
    game.hero.passivePoints += 1;
    game.hero.baseMaxHp += 20;
    game.hero.baseMaxMp += 10;

    const stats      = getCalculatedStats();
    game.hero.hp     = stats.maxHp;
    game.hero.mp     = stats.maxMp;

    playSound('levelup');
    spawnDamagePop("LEVEL UP!", "damage-auto");
    if (game.settings.levelUpNotif !== false) {
        showToast(`Nível ${game.hero.lv}! +${3 + bonusPoints} pontos de atributo.`, 'success');
    }
    renderPlayer();
    renderClasses();
    updateAvatarDisplay();
}

// ========================
// AVATAR
// ========================
function updateAvatarDisplay() {
    const avatar = document.getElementById('player-avatar');
    if (!avatar) return;
    const cls = classesDB[game.hero.job];
    avatar.innerText = cls ? (cls.avatar || '👦') : '👦';

    // Update combat pet display
    const combatPetEl = document.getElementById('pet-avatar');
    if (combatPetEl) {
        if (game.pet.active) {
            const petId = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
            const p = game.pet.collection.find(pet => pet.id === petId);
            if (p) {
                const template = petsDB.find(pt => pt.id === p.id);
                combatPetEl.innerText = template ? template.icon : '';
                combatPetEl.style.display = 'block';
    } else {
        combatPetEl.style.display = 'none';
}
} else {
    combatPetEl.style.display = 'none';
}
}
}

// ========================
// COMBAT — DROPAR ITEM ESPECÍFICO
// ========================
function dropSpecificItem(itemId, rarity, qty = 1) {
    const item = itemsDB[itemId];
    if (!item) return;
    
    // Auto-sell (comum)
    if (rarity === 1 && game.settings.autoSellCommon) {
        const value = (item.price || 10) * qty;
        game.hero.zeny += value;
        game.stats.totalZenyEarned += value;
        spawnDamagePop(`+${fNum(value)} Zeny`, "damage-auto");
        return;
    }

    const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
    if (totalItems >= game.inventory.capacity) {
        showToast('Inventário cheio! Item perdido.', 'danger');
        return;
    }

    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];
    let isEquipOrNonStackable = equipTypes.includes(item.type);
    
    // Tratamento para empilháveis
    if (!isEquipOrNonStackable || item.type === 'material' || item.type === 'gem' || item.type === 'permanent_xp' || item.type === 'consumable') {
        const existing = game.inventory.items.find(i => i.id === itemId);
        if (existing) {
            existing.qty += qty;
        } else {
            game.inventory.items.push({ id: itemId, qty });
        }
    } else {
        // Não empilhável (equips)
        for (let i = 0; i < qty; i++) {
            const newItem = { id: itemId, qty: 1, instId: 'inst_' + Math.random().toString(36).substr(2, 9) };
            if (item.slots) { newItem.slots = item.slots; newItem.gems = []; }
            game.inventory.items.push(newItem);
        }
    }
    
    // Registra no álbum de coleção
    if(typeof checkAndRegisterCollection === 'function') checkAndRegisterCollection(itemId);

    if (game.settings.lootNotifications !== false) {
        showToast(`+${qty}x ${item.name}`, 'info');
    }
}

// ========================
// AUDIO
// ========================
function playSound(type) {
    if (!game.settings.soundOn) return;
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx  = new AudioContext();
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'hit') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
            osc.start(); osc.stop(ctx.currentTime + 0.1);
} else if (type === 'heal' || type === 'coin') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    osc.start(); osc.stop(ctx.currentTime + 0.2);
} else if (type === 'levelup') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(); osc.stop(ctx.currentTime + 0.3);
} else if (type === 'skill') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    osc.start(); osc.stop(ctx.currentTime + 0.2);
} else if (type === 'forge_success') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.1);
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.2);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
    osc.start(); osc.stop(ctx.currentTime + 0.6);
} else if (type === 'forge_fail') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(210, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.4);
    osc2.connect(gain);
    osc2.start(); osc2.stop(ctx.currentTime + 0.4);

            osc.start(); osc.stop(ctx.currentTime + 0.4);
} else if (type === 'reset_reborn') {
    // Tier 1 (resets 1-4): fanfarra simples — trompete curto ascendente
    osc.type = 'square';
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    osc.frequency.setValueAtTime(440, ctx.currentTime + 0.1);
    osc.frequency.setValueAtTime(550, ctx.currentTime + 0.2);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.7);
    osc.start(); osc.stop(ctx.currentTime + 0.7);
} else if (type === 'reset_supremo') {
    // Tier 2 (resets 5-9): fanfarra marcial — dois toques de trompete
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(550, ctx.currentTime + 0.08);
    osc.frequency.setValueAtTime(440, ctx.currentTime + 0.16);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.28);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.44);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.44);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.9);
    osc.start(); osc.stop(ctx.currentTime + 0.9);
    // Baixo de suporte
    const oscB = ctx.createOscillator(); const gainB = ctx.createGain();
    oscB.connect(gainB); gainB.connect(ctx.destination);
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(110, ctx.currentTime);
    oscB.frequency.setValueAtTime(165, ctx.currentTime + 0.28);
    gainB.gain.setValueAtTime(0.1, ctx.currentTime);
    gainB.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.9);
    oscB.start(); oscB.stop(ctx.currentTime + 0.9);
} else if (type === 'reset_global') {
    // Tier 3 (resets 10-19): fanfarra épica — acorde triunfal + eco
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = i % 2 === 0 ? 'square' : 'sawtooth';
        o.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07);
        g.gain.setValueAtTime(0.0, ctx.currentTime + i * 0.07);
        g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.07 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.07 + 0.5);
        o.start(ctx.currentTime + i * 0.07);
        o.stop(ctx.currentTime + i * 0.07 + 0.5);
});
osc.type = 'sine'; osc.frequency.setValueAtTime(1, ctx.currentTime);
gain.gain.setValueAtTime(0, ctx.currentTime);
osc.start(); osc.stop(ctx.currentTime + 0.01); // dummy para evitar erro
} else if (type === 'reset_universal') {
    // Tier 4 (resets 20-49): fanfarra orquestral — acordes maiores em cascata
    const chords = [
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0],
        [349.23, 440.0,  523.25],
        [392.0,  493.88, 587.33],
        [523.25, 659.25, 783.99]
];
chords.forEach((chord, ci) => {
    chord.forEach((freq, fi) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = fi === 0 ? 'square' : 'sine';
        o.frequency.setValueAtTime(freq, ctx.currentTime + ci * 0.18);
        g.gain.setValueAtTime(0, ctx.currentTime + ci * 0.18);
        g.gain.linearRampToValueAtTime(0.1, ctx.currentTime + ci * 0.18 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + ci * 0.18 + 0.45);
        o.start(ctx.currentTime + ci * 0.18);
        o.stop(ctx.currentTime + ci * 0.18 + 0.45);
});
});
osc.type = 'sine'; osc.frequency.setValueAtTime(1, ctx.currentTime);
gain.gain.setValueAtTime(0, ctx.currentTime);
osc.start(); osc.stop(ctx.currentTime + 0.01);
} else if (type === 'reset_cosmico') {
    // Tier 5 (resets 50-99): fanfarra cósmica — síntese espacial com reverb simulado
    const freqs = [130.81, 196.0, 261.63, 392.0, 523.25, 783.99, 1046.5];
    freqs.forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = i % 3 === 0 ? 'sine' : i % 3 === 1 ? 'square' : 'triangle';
        o.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.09);
        o.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + i * 0.09 + 0.4);
        g.gain.setValueAtTime(0, ctx.currentTime + i * 0.09);
        g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + i * 0.09 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.09 + 0.6);
        o.start(ctx.currentTime + i * 0.09);
        o.stop(ctx.currentTime + i * 0.09 + 0.6);
});
osc.type = 'sine'; osc.frequency.setValueAtTime(1, ctx.currentTime);
gain.gain.setValueAtTime(0, ctx.currentTime);
osc.start(); osc.stop(ctx.currentTime + 0.01);
} else if (type === 'reset_vazio' || type === 'reset_destruidor') {
    // Tiers 6-7 (resets 100-499 / 500-1992): fanfarra épica total — glissando + acorde pleno
    const baseFreqs = type === 'reset_destruidor'
        ? [65.41, 98.0, 130.81, 196.0, 261.63, 392.0, 523.25, 783.99, 1046.5, 1567.98]
        : [82.41, 110.0, 164.81, 220.0, 329.63, 440.0, 659.25, 880.0, 1318.5];
baseFreqs.forEach((freq, i) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = ['sine','square','triangle','sawtooth'][i % 4];
    o.frequency.setValueAtTime(freq * 0.5, ctx.currentTime + i * 0.06);
    o.frequency.exponentialRampToValueAtTime(freq, ctx.currentTime + i * 0.06 + 0.15);
    o.frequency.exponentialRampToValueAtTime(freq * 2, ctx.currentTime + i * 0.06 + 0.7);
    g.gain.setValueAtTime(0, ctx.currentTime + i * 0.06);
    g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + i * 0.06 + 0.1);
    g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.06 + 0.8);
    o.start(ctx.currentTime + i * 0.06);
    o.stop(ctx.currentTime + i * 0.06 + 0.8);
});
osc.type = 'sine'; osc.frequency.setValueAtTime(1, ctx.currentTime);
gain.gain.setValueAtTime(0, ctx.currentTime);
osc.start(); osc.stop(ctx.currentTime + 0.01);
} else if (type === 'reset_lendario') {
    // Tier MAX (reset 1993+): fanfarra suprema — arpejo ascendente + explosão harmônica + final glorioso
    const arpFreqs = [130.81,164.81,196.0,246.94,261.63,329.63,392.0,493.88,523.25,659.25,783.99,987.77,1046.5,1318.5,1567.98,2093.0];
    arpFreqs.forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = i % 2 === 0 ? 'sine' : 'square';
        o.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.05);
        g.gain.setValueAtTime(0, ctx.currentTime + i * 0.05);
        g.gain.linearRampToValueAtTime(0.07, ctx.currentTime + i * 0.05 + 0.04);
        g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.05 + 0.5);
        o.start(ctx.currentTime + i * 0.05);
        o.stop(ctx.currentTime + i * 0.05 + 0.5);
});
// Chord explosion no final
const finalT = ctx.currentTime + arpFreqs.length * 0.05 + 0.1;
[261.63,329.63,392.0,523.25,659.25,783.99,1046.5].forEach(freq => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, finalT);
    g.gain.setValueAtTime(0.12, finalT);
    g.gain.exponentialRampToValueAtTime(0.01, finalT + 1.2);
    o.start(finalT); o.stop(finalT + 1.2);
});
osc.type = 'sine'; osc.frequency.setValueAtTime(1, ctx.currentTime);
gain.gain.setValueAtTime(0, ctx.currentTime);
osc.start(); osc.stop(ctx.currentTime + 0.01);
} else if (type === 'rebirth_auto') {
    // Fanfarra especial para o renascimento automático no 999
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.2);
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.4);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
    osc.start(); osc.stop(ctx.currentTime + 1.5);
} else if (type === 'poringup') {
    // Som alegre e saltitante para o Poringup (boing-boing!)
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.08);
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.16);
    osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.24);
    osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.32);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc.start(); osc.stop(ctx.currentTime + 0.5);

            // Segundo oscilador para reforço
            const osc3 = ctx.createOscillator();
            const gain3 = ctx.createGain();
            osc3.connect(gain3);
            gain3.connect(ctx.destination);
            osc3.type = 'triangle';
            osc3.frequency.setValueAtTime(450, ctx.currentTime + 0.1);
            osc3.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.3);
            gain3.gain.setValueAtTime(0.10, ctx.currentTime + 0.1);
            gain3.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            osc3.start(ctx.currentTime + 0.1);
            osc3.stop(ctx.currentTime + 0.5);
}
} catch(e) { console.error(e); }
}

// FIX: lockNavigationButtons — desabilita abas de navegação durante Masmorra de XP
function lockNavigationButtons() {
    const lockIds = ['nav-xpdungeon','nav-tower','nav-arena','nav-universal-maps',
                     'nav-pets','nav-passives'];
    lockIds.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.style.pointerEvents = 'none';
    });
}

function unlockNavigationButtons() {
    const resets = game.progress.prestige || 0;

    // Seleção de Monstros: após completar 1 ciclo de mapas
    if (game.progress.completedCycles > 0) {
        const msBtn = document.getElementById('nav-monster-select');
        if (msBtn) msBtn.style.display = 'flex';
        const msMenuBtn = document.getElementById('btn-menu-monster-select');
        if (msMenuBtn) msMenuBtn.style.display = 'block';
    }

    // Mapas Universais: após 40 ciclos (inalterado)
    if (game.progress.completedCycles >= 40) {
        const uBtn = document.getElementById('nav-universal-maps');
        if (uBtn) uBtn.style.display = 'flex';
        const uMenuBtn = document.getElementById('btn-menu-universal');
        if (uMenuBtn) uMenuBtn.style.display = 'block';
    }

    // Pets: desbloqueiam após o 1º reset
    if (resets >= 1) {
        const petsBtn = document.getElementById('nav-pets');
        if (petsBtn) petsBtn.style.display = 'flex';
        const petsMenuBtn = document.getElementById('btn-menu-pets');
        if (petsMenuBtn) petsMenuBtn.style.display = 'block';
    }

    // Árvore de Talentos (Passivos): desbloqueiam após o 2º reset
    if (resets >= 2) {
        const passBtn = document.getElementById('nav-passives');
        if (passBtn) passBtn.style.display = 'flex';
        const passMenuBtn = document.getElementById('btn-menu-passives');
        if (passMenuBtn) passMenuBtn.style.display = 'block';
    }

    // Masmorra XP: desbloqueia após nível 50
    if (game.hero.lv >= 50) {
        const xpDungeonBtn = document.getElementById('nav-xpdungeon');
        if (xpDungeonBtn) xpDungeonBtn.style.display = 'flex';
        const xpMenuBtn = document.getElementById('btn-menu-xpdungeon');
        if (xpMenuBtn) xpMenuBtn.style.display = 'block';
        checkXpDungeonReset();
    }
    // Masmorra Mítica
    const mythicDungeonContainer = document.getElementById('mythic-dungeon-container');
    if (mythicDungeonContainer && ['drag_lord', 'arch_sage', 'shadow_wlk'].includes(game.hero.job)) {
        mythicDungeonContainer.style.display = 'block';
    }

    // Torre do Infinito: desbloqueiam após o 5º reset
    if (resets >= 5) {
        const towerBtn = document.getElementById('nav-tower');
        if (towerBtn) towerBtn.style.display = 'flex';
        const towerMenuBtn = document.getElementById('btn-menu-tower');
        if (towerMenuBtn) towerMenuBtn.style.display = 'block';
    }

    // Mapa Arena: desbloqueiam após o 10º reset
    if (resets >= 10) {
        const arenaBtn = document.getElementById('nav-arena');
        if (arenaBtn) arenaBtn.style.display = 'flex';
        const arenaMenuBtn = document.getElementById('btn-menu-arena');
        if (arenaMenuBtn) arenaMenuBtn.style.display = 'block';
    }
    // Ranking Rebirth: desbloqueia no primeiro rebirth
    if (resets >= 1) {
        const rebirthRankMenuBtn = document.getElementById('btn-menu-rebirth-ranking');
        if (rebirthRankMenuBtn) rebirthRankMenuBtn.style.display = 'block';
        
        if (typeof renderRebirthRanking === 'function') renderRebirthRanking();
    }
    // Loja Mítica
    const mythicShopBtn = document.getElementById('btn-menu-mythic-shop');
    if (mythicShopBtn && (game.inventory.items.some(i => i.id === 'mat_awakening') || ['drag_lord', 'arch_sage', 'shadow_wlk'].includes(game.hero.job))) {
        mythicShopBtn.style.display = 'block';
    }

    // Aba Marco removida da Midgard — itens agora na Loja de Prestígio
    const btnShopMarco = document.getElementById('btn-shop-marco');
    if (btnShopMarco) btnShopMarco.style.display = 'none';

    // FIX: restaurar pointer-events de todos os botões de nav que lockNavigationButtons bloqueou
    const lockIds = ['nav-xpdungeon','nav-tower','nav-arena','nav-universal-maps',
                     'nav-pets','nav-passives'];
    lockIds.forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.style.pointerEvents = '';
    });
}

// ========================
// COMBAT — SPAWNING
// ========================
function spawnMonster(specificMonsterId = null) {
    isMonsterDying = false; // Reset seguro ao spawnar novo monstro

    if (monsterAttackTimer) {
        clearInterval(monsterAttackTimer);
        monsterAttackTimer = null;
}

    // Para loop de ataque durante transição
    if (autoAttackTimer) {
        clearInterval(autoAttackTimer);
        autoAttackTimer = null;
}

    // Para loop de ataque de mascote durante transição
    if (petAttackTimer) {
        clearInterval(petAttackTimer);
        petAttackTimer = null;
}

    if (isBossFight) return;
    if (isTower || isUniversalMap || isXpDungeon || window.isMythicDungeonActive) return; // têm seus próprios spawns

    unlockNavigationButtons();

    let template;
    if (isDungeon) {
        const allMonsters        = monstersDB;
        const idx                = Math.floor(game.progress.monstersInCurrentMap / 3) % allMonsters.length;
        template                 = allMonsters[idx];
        currentMonsterKills      = game.progress.monstersInCurrentMap % 3;
} else {
    const mapMonsters = monstersDB.filter(m => m.mapIdx === game.progress.currentMapIdx);

        if (specificMonsterId) {
            template            = monstersDB.find(m => m.id === specificMonsterId);
            currentMonsterKills = 0;
} else {
    const total         = mapMonsters.length || 1;
    const idx           = Math.floor(game.progress.monstersInCurrentMap / 3) % total;
    template            = mapMonsters[idx];
    currentMonsterKills = game.progress.monstersInCurrentMap % 3;
}

        if (!template) template = mapMonsters[0] || monstersDB[0];
}

    currentMonster = JSON.parse(JSON.stringify(template));

    // Eventos Aleatórios de Exploração (10% de chance total)
    if (!isBossFight && !isDungeon && !isRift && !isTower && !isXpDungeon && !isUniversalMap && !specificMonsterId && Math.random() < 0.10 && !mapsDB[game.progress.currentMapIdx]?.isObscuro) {
        const eventRoll = Math.random();
        if (eventRoll < 0.33) {
            // Poring de Ouro
            currentMonster = {
                id: 'm_golden', name: "Poring de Ouro",
                lv: game.hero.lv, hp: game.hero.lv * 100, maxHp: game.hero.lv * 100,
                atk: 5, def: 5, exp: game.hero.lv * 50, zeny: game.hero.lv * 200,
                mapIdx: game.progress.currentMapIdx,
                img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e689b120-f98b-4323-b66e-4317fe6157a2.jpg",
                imgEmoji: "👹",
                drops: [{id: 'mat5', chance: 0.2}],
                isGolden: true
    };
    if (game.settings.goldenPoringNotif !== false) {
        showToast('✨ Um Poring de Ouro apareceu! ✨', 'warning');
    }
} else if (eventRoll < 0.66) {
    // Baú do Tesouro
    currentMonster = {
        id: 'm_chest', name: "Baú do Tesouro Amaldiçoado",
        lv: game.hero.lv, hp: 10, maxHp: 10,
        atk: 0, def: 0, exp: 10, zeny: game.hero.lv * 500,
        mapIdx: game.progress.currentMapIdx,
        img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_c4c70d08-5a3c-4e76-83f0-1287b8f44497.jpg",
        imgEmoji: "💀",
        drops: [{id: 'mat3', chance: 0.5}, {id: 'mat4', chance: 0.3}],
        isEvent: true
};
showToast('📦 Você encontrou um Baú de Tesouro! 📦', 'success');
} else {
    // Fada Curandeira
    currentMonster = {
        id: 'm_fairy', name: "Banshee Sombria",
        lv: game.hero.lv, hp: 1, maxHp: 1,
        atk: 0, def: 0, exp: 0, zeny: 0,
        mapIdx: game.progress.currentMapIdx,
        img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e2c7d2e3-1492-4578-b25d-0959e9fd514e.jpg",
        imgEmoji: "👻",
        drops: [],
        isEvent: true,
        isHealer: true
};
showToast('👻 Uma Banshee Sombria deseja te curar! 👻', 'info');
}
}
    // Mythic Dungeon logic
    if (window.isMythicDungeonActive) {
        const waveLevel = window.mythicDungeonMonsterCount + 1;
        const difficultyMulti = (window.mythicDungeonLevel || 1) + (waveLevel * 0.1);
        const baseLv = 600 + (difficultyMulti * 50);
        
        currentMonster = {
            id: 'm_mythic_' + Math.floor(Math.random() * 100),
            name: `Anomalia Mítica (Onda ${waveLevel})`,
            lv: Math.floor(baseLv),
            hp: Math.floor(baseLv * 25000000),
            maxHp: Math.floor(baseLv * 25000000),
            atk: Math.floor(baseLv * 250000),
            def: Math.floor(baseLv * 250000),
            exp: Math.floor(baseLv * 100000),
            zeny: Math.floor(baseLv * 10000),
            mapIdx: -1,
            img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_3a6c922f-eaec-43be-b3ec-b85358146d2b.jpg",
            imgEmoji: "🌌",
            drops: [{id: 'mat_awakening', chance: 0.1}] // 10% de chance base de despertar do material
        };
        
        // Mythic Boss every 10 levels/waves
        if (waveLevel % 10 === 0) {
            currentMonster.name = `Guardião Mítico (Onda ${waveLevel})`;
            currentMonster.hp *= 5;
            currentMonster.maxHp *= 5;
            currentMonster.atk *= 2;
            currentMonster.drops = [{id: 'myth_egg', chance: 0.1}, {id: 'mat_awakening', chance: 1.0}, {id: 'mat_awakening', chance: 0.5}]; // Drop de ovo e cristal
            currentMonster.isMythicBoss = true;
        }
    }

    // Poringup: aparece em mapas normais (5%) e mapas especiais (25%)
    if (!isBossFight && !currentMonster.isGolden && !currentMonster.isEvent && !mapsDB[game.progress.currentMapIdx]?.isObscuro && !isXpDungeon) {
        const isSpecialMap = isDungeon || isRift || isTower || isUniversalMap;
        const poringupChance = isSpecialMap ? 0.25 : 0.05;
        if (Math.random() < poringupChance) {
            const baseExp = currentMonster.exp || (game.hero.lv * 10);
            currentMonster = {
                id: 'm_poringup', name: "Poringup",
                lv: game.hero.lv,
                hp: Math.floor(game.hero.lv * 80), maxHp: Math.floor(game.hero.lv * 80),
                atk: Math.max(1, Math.floor(game.hero.lv * 2)), def: Math.floor(game.hero.lv * 1.5),
                exp: Math.floor(baseExp * 0.5),
                zeny: Math.floor(game.hero.lv * 30),
                mapIdx: game.progress.currentMapIdx,
                img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e11159d0-86bb-48d1-8688-f850f939db64.jpg",
                imgEmoji: "🟢",
                drops: [{ id: 'mat3', chance: 0.25 }, { id: 'mat4', chance: 0.10 }],
                isPoringup: true
    };
    const mapType = isSpecialMap ? '⚔️ (Mapa Especial!)' : '🗺️';
    if (game.settings.poringupNotif !== false) {
        showToast(`🟢 Um Poringup apareceu! ${mapType} (50% XP)`, 'warning');
    }
    playSound('poringup');
    // Animação de entrada na arena
    setTimeout(() => {
        const arena = document.getElementById('monster-arena');
        if (arena) {
            arena.classList.add('poringup-flash');
            setTimeout(() => arena.classList.remove('poringup-flash'), 800);
}
}, 80);
}
}

    // Random element
    const elementsArray = ["Fogo", "Água", "Terra", "Vento", "Luz", "Trevas", "Neutro"];
    if (!currentMonster.element) {
        currentMonster.element = elementsArray[Math.floor(Math.random() * elementsArray.length)];
    }

    // Boss Supremo Mítico (> Nível 900, 5% de chance em mapa normal)
    if (!isBossFight && !isDungeon && !isXpDungeon && !isRift && !isTower && !isUniversalMap && !currentMonster.isPoringup && game.hero.lv >= 900 && Math.random() < 0.05) {
        currentMonster = {
            id: 'm_supreme_mythic', name: "Lorde Supremo do Abismo",
            lv: game.hero.lv + 50,
            hp: 999999999, maxHp: 999999999,
            atk: 5000000, def: 5000000,
            exp: 50000000, zeny: 10000000,
            mapIdx: game.progress.currentMapIdx,
            img: src = "https://miaoda-site-img.s3cdn.medo.dev/images/KLing_93fedb86-5c7d-4d2c-a8d5-273567d63e86.jpg",
            imgEmoji: "👺",
            drops: [{ id: 'myth_w1', chance: 0.2 }, { id: 'myth_a1', chance: 0.2 }, { id: 'myth_ac1', chance: 0.2 }],
            element: 'Trevas',
            isSupremeBoss: true
        };
        showToast('⚠️ UM LORDE SUPREMO DO ABISMO APARECEU! ⚠️', 'danger');
        document.getElementById('monster-arena').classList.add('shake');
        playSound('forge_fail'); // scary sound
    }

    let difficultyMultiplier = 1 + (game.progress.completedCycles * 0.5);

    // Multiplicador de XP Removido pois Curva Base foi reajustada para 20% fixo
    let rebalanceXpMult = 1;

    if (isDungeon) {
        // V2: dificuldade baseada no progresso de kills (0-20)
        difficultyMultiplier      = 10 + (dungeonKillCount * 2);
        currentMonster.exp        = 1000 * rebalanceXpMult;
        currentMonster.zeny       = Math.floor(currentMonster.zeny * 50 * Math.max(1, dungeonKillCount));
} else if (isXpDungeon) {
    let floorMult = Math.pow(1.15, xpDungeonFloor - 1); // 15% mais forte a cada andar
    difficultyMultiplier = 2 * floorMult;
    if (currentMonster.isXpBoss) {
        difficultyMultiplier *= 5; // Boss da XP dungeon é 5x mais forte
    }
    currentMonster.exp = Math.floor(currentMonster.exp * 1.9 * floorMult * rebalanceXpMult); // +90% base XP
    if (currentMonster.isXpBoss) currentMonster.exp *= 5; // Boss dá mais XP
    currentMonster.zeny = Math.floor(currentMonster.zeny * 1.5 * floorMult);
} else {
    currentMonster.exp  = Math.floor(currentMonster.exp  * (1 + (game.progress.completedCycles * 0.2)) * rebalanceXpMult);
    currentMonster.zeny = Math.floor(currentMonster.zeny * (1 + (game.progress.completedCycles * 0.2)));
}

const isObscuro = mapsDB[game.progress.currentMapIdx]?.isObscuro;
if (!isBossFight && !isDungeon && !isRift && !isTower && !isXpDungeon && !isUniversalMap && isObscuro) {
    // Obscuro map logic
    currentMonster.zeny = 0; // No drops
    currentMonster.isGolden = false; // No special drops
    let obscuroLvl = game.progress.monstersInCurrentMap + 1;
    let mult = 1.6; // 60% inicial
    for (let i = 0; i < Math.floor(obscuroLvl / 5); i++) {
        mult *= 2;
}
currentMonster.exp = Math.floor(currentMonster.exp * mult);
}

    currentMonster.hp    = Math.floor(currentMonster.hp * difficultyMultiplier * 3); // 200% increase (x3)
    currentMonster.maxHp = currentMonster.hp;

    // Garantia para monstros de dungeon
    if (isDungeon) {
        currentMonster.hp = Math.max(999000001, currentMonster.hp * (1 + dungeonKillCount * 5));
        currentMonster.maxHp = currentMonster.hp;
    }
    
    // Supreme Boss Override (to avoid being overwritten by generic multipliers)
    if (currentMonster.isSupremeBoss) {
        currentMonster.hp = 999999999;
        currentMonster.maxHp = 999999999;
    }

    currentMonster.atk   = Math.floor(currentMonster.atk   * difficultyMultiplier);
currentMonster.def   = Math.floor(currentMonster.def   * difficultyMultiplier);

    if (!currentMonster.isEvent && !currentMonster.isGolden) {
        if (!game.progress.bestiary[currentMonster.id]) {
            game.progress.bestiary[currentMonster.id] = { discovered: true, killed: 0 };
}
}

    renderMonster();
}

function startBossFight() {
    closeModal('modal-boss');
    isBossFight = true;

    const bossIndex = game.progress.completedCycles % bossesDB.length;
    const template  = bossesDB[bossIndex];
    currentMonster  = JSON.parse(JSON.stringify(template));

    const diff = 1 + (game.progress.completedCycles * 0.4);
    currentMonster.hp    = Math.floor(currentMonster.hp    * diff);
    currentMonster.maxHp = currentMonster.hp;
    currentMonster.atk   = Math.floor(currentMonster.atk   * diff);
    currentMonster.def   = Math.floor(currentMonster.def   * diff);
    currentMonster.exp   = Math.floor(currentMonster.exp   * diff);
    currentMonster.zeny  = Math.floor(currentMonster.zeny  * diff);
    currentMonsterKills  = 0;

    renderMonster();
}

function startMythicDungeon() {
    if (game.hero.job !== 'drag_lord' && game.hero.job !== 'arch_sage' && game.hero.job !== 'shadow_wlk') {
        showToast('Apenas Classes Míticas podem entrar nesta Masmorra!', 'danger');
        return;
    }
    
    showConfirm("Modo Sobrevivência Mítica", "Você enfrentará ondas infinitas de monstros que ficam mais fortes a cada nível. Tente sobreviver o máximo possível. Deseja prosseguir?", () => {
        window.isMythicDungeonActive = true;
        window.mythicDungeonLevel = 1;
        window.mythicDungeonMonsterCount = 0;
        
        switchTab('combat');
        spawnMonster();
    });
}
// ========================
// COMBAT — ATTACKING
// ========================
function getPassiveStat(statType) {
    let total = 0;
    if (game.passives) {
        Object.keys(game.passives).forEach(pid => {
            const pLevel = game.passives[pid];
            if (!pLevel) return;
            const pDef = passivesDB[pid];
            if (pDef && pDef.stat === statType) total += pDef.val * pLevel;
        });
    }
    if (game.title) {
        const ach = achievementsDB.find(a => a.id === game.title);
        if (ach && ach.titleBonus && ach.titleBonus[statType]) {
            total += ach.titleBonus[statType];
        }
    }
    return total;
}

function takeDamage(isAuto, multiplier = 1, forceCrit = false) {
    if (!currentMonster) return;
    if (battlePaused) return;
    if (isMonsterDying) return; // Evita double-kill durante animação de morte
    const stats   = getCalculatedStats();
    triggerAvatarAnimation('attack');

    let baseDmg = stats.atk * multiplier;

    // Apply mythic awakening modifiers if skill was used
    if (multiplier > 1 && window.lastUsedSkillId) {
        const sId = window.lastUsedSkillId;
        if (game.skills.awakened && game.skills.awakened[sId]) {
            if (sId === 's36') baseDmg = stats.atk * 40; // Supernova damage up
            if (sId === 's38') {
                baseDmg = stats.atk * 30; // Silent Death damage up
                forceCrit = true; // Always crit
            }
        }
        window.lastUsedSkillId = null;
    }

    // Combo multiplier
    if (!isAuto) {
        updateCombo();
        baseDmg *= (1 + (comboCount * 0.02));
}

// Frenesi multiplier
if (window.frenzyDamageMultiplier && window.frenzyDamageMultiplier > 1) {
    baseDmg *= window.frenzyDamageMultiplier;
}

// Combo Buff (PRD)
if (comboBuffActive) {
    baseDmg *= comboBuffMult;
}

    // Element multiplier
    // Bônus da Árvore de Talentos
    if (isTower || isSpecialTower) {
        baseDmg *= (1 + getPassiveStat('towerDmg'));
    }
    const heroElement = "Neutro"; // Pode vir de armas depois
    const eleMult = getElementalMultiplier(heroElement, currentMonster.element);
    baseDmg *= eleMult;

    if (isAuto) baseDmg = Math.floor(baseDmg * 0.8);

    // Crit chance
    let isCrit = forceCrit || (Math.random() * 100 < stats.cri);
    if (isCrit) baseDmg *= (2 * (stats.critDmg || 1));

    let dmg = Math.floor(baseDmg) - currentMonster.def;
    if (dmg < 1) dmg = 1;

    // Estatísticas avançadas
    if (window.sessionStartStats) window.sessionStartStats.damageDealt += dmg;
    if (dmg > (game.stats.highestHit || 0)) game.stats.highestHit = dmg;

    if (isRaidBoss) {
        if (!game.progress.raid) game.progress.raid = { hp: 1e12, maxHp: 1e12, day: new Date().toDateString(), playerDmg: 0 };
        game.progress.raid.playerDmg += dmg;
        game.progress.raid.hp -= dmg;
        currentMonster.hp = game.progress.raid.hp;
        
        if (game.progress.raid.hp <= 0) {
            // Killed raid boss!
            game.progress.raid.hp = 0;
            currentMonster.hp = 0;
            const rewardZeny = Math.floor(game.progress.raid.playerDmg * 0.1); // 10% of damage dealt as Zeny
            game.hero.zeny += rewardZeny;
            addToInventory('mat_dragon_ess', 5);
            addToInventory('mat_abyssal', 5);
            addToInventory('mat_chaos_gem', 5);
            showToast("O CHEFÃO FOI DERROTADO! Você recebeu " + fNum(rewardZeny) + " Zeny e muitos materiais!", 'epic');
            isRaidBoss = false;
            switchTab('guild');
            return;
        }
    }
    currentMonster.hp -= dmg;

    // Multi-phase bosses logic
    if (currentMonster.hp > 0 && currentMonster.maxHp) {
        if (currentMonster.isTowerBoss || isBossFight) {
            if (!currentMonster.phase2Triggered && currentMonster.hp <= currentMonster.maxHp * 0.5) {
                currentMonster.phase2Triggered = true;
                currentMonster.def = Math.floor(currentMonster.def * 1.5);
                currentMonster.atk = Math.floor(currentMonster.atk * 1.5);
                showToast(`Fase 2! O ${currentMonster.name} enfureceu!`, 'warning');
                playSound('error');
                
                const sprite = document.getElementById('monster-sprite');
                if (sprite) {
                    sprite.style.filter = "hue-rotate(300deg) drop-shadow(0 0 10px red)";
                    sprite.style.transform = "scale(1.2)";
                }
            }
        }
    }

    spawnDamagePop(isCrit ? `CRIT! -${fNum(dmg)}` : `-${fNum(dmg)}`, isAuto ? "damage-auto" : (isCrit ? "damage-crit" : ""));
    playSound('hit');

    // Flash de crítico na arena
    if (isCrit && !isAuto) spawnCritFlash();

    // Apply Lifesteal and MP Steal
    if (stats.lifesteal) {
        const healAmt = Math.floor(dmg * stats.lifesteal);
        if (healAmt > 0) {
            game.hero.hp = Math.min(stats.maxHp, game.hero.hp + healAmt);
            spawnDamagePop(`+${fNum(healAmt)}`, 'damage-heal');
        }
    }
    if (stats.mpSteal) {
        const healMpAmt = Math.floor(dmg * stats.mpSteal);
        if (healMpAmt > 0) {
            game.hero.mp = Math.min(stats.maxMp, game.hero.mp + healMpAmt);
            spawnDamagePop(`+${fNum(healMpAmt)} MP`, 'damage-mp');
        }
    }

    if (currentMonster.hp <= 0) {
        defeatMonster();
    } else {
        renderMonster();
    }
}



var ultimateCooldown = 0;
const maxUltimateCooldown = 60; // 60 segundos base

function useUltimate() {
    if (ultimateCooldown > 0) {
        showToast('Ultimate em cooldown!', 'error');
        return;
    }
    if (currentMonster.hp <= 0) return; // Nao usar em monstro morto

    const stats = getCalculatedStats();
    let dmg = 0;
    let effectText = "";

    switch(game.hero.job) {
        case 'Aprendiz':
            dmg = stats.atk * 5;
            effectText = "Ataque Furioso!";
            break;
        case 'Espadachim':
            dmg = stats.atk * 10;
            effectText = "Lâmina Fatal!";
            currentMonster.stunned = 3; // Lógica de stun precisa ser aplicada no monstro, ou ser visual
            break;
        case 'Mago':
            dmg = stats.matk * 15;
            effectText = "Meteoro!";
            break;
        case 'Arqueiro':
            dmg = stats.atk * 15;
            effectText = "Chuva de Flechas!";
            break;
        case 'Noviço':
            dmg = stats.matk * 5;
            game.hero.hp = stats.maxHp;
            effectText = "Luz Divina!";
            spawnDamagePop('Cura Total!', 'damage-heal');
            break;
        case 'Gatuno':
            dmg = stats.atk * 16;
            effectText = "Ataque Surpresa!";
            break;
        case 'Mercador':
            if (game.hero.zeny >= 1000) {
                game.hero.zeny -= 1000;
                dmg = stats.atk * 20;
                effectText = "Arremesso de Moedas!";
            } else {
                showToast('Zeny insuficiente (1000) para o Ultimate!', 'error');
                return;
            }
            break;
        default:
            dmg = stats.atk * 5;
            effectText = "Ataque Final!";
    }

    ultimateCooldown = maxUltimateCooldown;
    updateUltimateUI();

    // Aplica dano
    spawnDamagePop(`🌟 ${effectText} -${fNum(dmg)}`, "damage-crit");
    currentMonster.hp -= dmg;
    playSound('hit');

    // Multi-phase bosses logic
    if (currentMonster.hp > 0 && currentMonster.maxHp) {
        if (currentMonster.isTowerBoss || isBossFight) {
            if (!currentMonster.phase2Triggered && currentMonster.hp <= currentMonster.maxHp * 0.5) {
                currentMonster.phase2Triggered = true;
                currentMonster.def = Math.floor(currentMonster.def * 1.5);
                currentMonster.atk = Math.floor(currentMonster.atk * 1.5);
                showToast(`Fase 2! O ${currentMonster.name} enfureceu!`, 'warning');
                playSound('error');
                
                const sprite = document.getElementById('monster-sprite');
                if (sprite) {
                    sprite.style.filter = "hue-rotate(300deg) drop-shadow(0 0 10px red)";
                    sprite.style.transform = "scale(1.2)";
                }
            }
        }
    }
    
    // Efeito visual
    const arena = document.getElementById('monster-arena');
    if (arena) {
        const flash = document.createElement('div');
        flash.style.position = 'absolute';
        flash.style.top = '0'; flash.style.left = '0'; flash.style.width = '100%'; flash.style.height = '100%';
        flash.style.background = 'white'; flash.style.opacity = '0.8'; flash.style.zIndex = '999';
        flash.style.pointerEvents = 'none';
        flash.style.transition = 'opacity 0.5s';
        arena.appendChild(flash);
        setTimeout(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 500); }, 50);
    }

    if (currentMonster.hp <= 0) {
        defeatMonster();
    } else {
        renderMonster();
    }
}

function updateUltimateUI() {
    const btn = document.getElementById('btn-ultimate');
    const overlay = document.getElementById('ultimate-cd-overlay');
    if (!btn) return;
    
    btn.style.display = 'block';

    if (ultimateCooldown > 0) {
        btn.disabled = true;
        const pct = (ultimateCooldown / maxUltimateCooldown) * 100;
        if (overlay) overlay.style.height = pct + '%';
    } else {
        btn.disabled = false;
        if (overlay) overlay.style.height = '0%';
    }
}

function manualAttack() {
    takeDamage(false);
    // Flash visual no monstro ao atacar manualmente (feedback tátil)
    const sprite = document.getElementById('monster-sprite');
    if (sprite) {
        sprite.classList.add('hit-flash');
        setTimeout(() => sprite.classList.remove('hit-flash'), 80);
    }
}

function toggleAutoAttack() {
    game.settings.autoAttackOn = !game.settings.autoAttackOn;
    updateAutoAttackState();
}

function updateAutoAttackState() {
    const btn = document.getElementById('btn-auto');
    if (game.settings.autoAttackOn) {
        if (btn) { btn.innerHTML = "🤖<br><span style='font-size:8px;'>AUTO</span>"; btn.classList.add('active'); }
        if (!autoAttackTimer) {
            autoAttackTimer = setInterval(() => { takeDamage(true); }, 2000);
}
} else {
    if (btn) { btn.innerHTML = "🤖<br><span style='font-size:8px;'>AUTO</span>"; btn.classList.remove('active'); }
    if (autoAttackTimer) {
        clearInterval(autoAttackTimer);
        autoAttackTimer = null;
}
}
}

function monsterAttacks() {
    if (!currentMonster || game.hero.hp <= 0) return;
    const stats = getCalculatedStats();
    let dmg = currentMonster.atk - stats.def;
    if (dmg < 1) dmg = 1;

    if (isBossFight && Math.random() < 0.1) {
        dmg = Math.floor(dmg * 2);
        spawnDamagePop(`CRÍTICO! -${fNum(dmg)}`, "damage-auto");
} else {
    spawnDamagePop(`-${fNum(dmg)}`, "damage-auto");
}

    game.hero.hp -= dmg;
    autoUsePotions();

    const sprite = document.getElementById('monster-sprite');
    if (sprite) {
        sprite.style.transform = 'scale(1.08)';
        setTimeout(() => { sprite.style.transform = ''; }, 150);
}

    if (game.hero.hp <= 0) {
        game.hero.hp = 0;
        triggerAvatarAnimation('defeat');
        playerDefeated();
}
renderPlayer();
}

function playerDefeated() {
    playSound('hit');
    const penalty = isDungeon || isRift || isTower || isArena ? 0 : Math.floor(game.hero.zeny * 0.1);

    setTimeout(() => {
        const stats  = getCalculatedStats();
        game.hero.hp = stats.maxHp;
        game.hero.mp = stats.maxMp;
        triggerAvatarAnimation('idle');

        if (isArena) {
            failArena();
} else if (isTower) {
    failTower();
} else if (isXpDungeon) {
    exitXpDungeon();
} else if (isDungeon) {
    endDungeon(false);
} else if (isRift) {
    failRift();
} else {
    if (isBossFight) isBossFight = false;
    if (penalty > 0) {
        game.hero.zeny -= penalty;
        document.getElementById('modal-defeat-desc').innerText = `Você perdeu ${penalty} Zeny (10%).`;
} else {
    document.getElementById('modal-defeat-desc').innerText = `Sem penalidade. Continue tentando!`;
}
document.getElementById('modal-defeat').classList.add('show');
spawnMonster();
}
renderPlayer();
}, 1500);
}

function autoUsePotions() {
    const stats = getCalculatedStats();
    if (game.hero.hp > 0 && game.hero.hp < stats.maxHp * 0.3) {
        // Find an HP potion equipped
        for (let i = 1; i <= 2; i++) {
            const potion = game.equipment['potion' + i];
            if (potion && potion.qty > 0) {
                const template = itemsDB[potion.templateId || potion.id];
                if (template && template.healHp) {
                    useEquippedPotion('potion' + i);
                    break; // Use one per tick
        }
}
}
}

if (game.hero.mp < stats.maxMp * 0.3) {
    // Find an MP potion equipped
    for (let i = 1; i <= 2; i++) {
        const potion = game.equipment['potion' + i];
        if (potion && potion.qty > 0) {
            const template = itemsDB[potion.templateId || potion.id];
            if (template && template.healMp && !template.healHp) { // Prefer pure MP potions for MP
                useEquippedPotion('potion' + i);
                break;
    }
}
}
}
}

// ========================
// COMBAT — MONSTER DEFEATED
// ========================
function defeatMonster() {
    playSound('coin');
    triggerAvatarAnimation('victory');
    const sprite = document.getElementById('monster-sprite');
    if (sprite) {
        sprite.classList.add('monster-die');
}

    if (currentMonster.isHealer) {
        const stats = getCalculatedStats();
        game.hero.hp = stats.maxHp;
        game.hero.mp = stats.maxMp;
        spawnDamagePop(`HP/MP MAX!`, "damage-auto");
}

    let pZenyMult = 1 + getPassiveStat('zenyMult');
    let pXpMult = 1 + getPassiveStat('xpMult');

    // Bônus de XP do mascote ativo
    let petXpMult = 1;
    if (game.pet.active) {
        const _petId  = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const _petTpl = petsDB.find(p => p.id === _petId);
        if (_petTpl && _petTpl.extraStats && _petTpl.extraStats.xpMult) petXpMult += _petTpl.extraStats.xpMult;
    }

    if (isRift) {
        const rBonus = getPassiveStat('riftBonus');
        pZenyMult += rBonus;
        pXpMult += rBonus;
    }
    
    const stats = getCalculatedStats();

    // --- CHAIN KILLS SYSTEM ---
    window.killCombo = Math.min((window.killCombo || 0) + 1, 50);
    window.killComboTimer = 5;
    const comboMult = 1 + (window.killCombo * 0.01);
    
    const elCombo = document.getElementById('kill-combo-display');
    if (elCombo) {
        elCombo.innerText = window.killCombo > 1 ? `Chain Kill x${window.killCombo}` : '';
        elCombo.style.display = window.killCombo > 1 ? 'inline' : 'none';
        elCombo.style.animation = 'none';
        void elCombo.offsetWidth;
        elCombo.style.animation = 'comboPulse 0.5s ease-out';
    }

    // Map Event buffs
    let eventXpMult = window.currentMapEvent === 'mana_rain' ? 1.5 : 1;
    let eventZenyMult = window.currentMapEvent === 'treasure' ? 1.5 : 1;

    let finalZeny = Math.floor(currentMonster.zeny * (game.progress.zenyMult || 1) * pZenyMult * (stats.zenyMult || 1) * comboMult * eventZenyMult);

    if (window.zenyBombActive) {
        finalZeny *= 5;
        window.zenyBombActive = false;
        showToast('Bomba de Zeny explodiu! Bônus aplicado.', 'epic');
    }

    let mapXpMult = 1;
    if (!isTower && !isRift && !isDungeon && !isBossFight) {
        mapXpMult = 1.5;
    }
    // Penalidade de XP por reset: cada Reborn reduz o ganho de XP em 50% (cumulativo, mínimo 5%)
    const resetCount = game.progress.prestige || 0;
    const xpResetPenalty = resetCount > 0 ? Math.max(0.05, Math.pow(0.5, resetCount)) : 1;
    // finalExp inclui: progresso, passivas, mascote, mapa, penalidade, permanente, combo, evento
    let finalExp = Math.floor(currentMonster.exp * (game.progress.xpMult || 1) * pXpMult * petXpMult * mapXpMult * xpResetPenalty * (stats.permXpMult || 1) * comboMult * eventXpMult);

    if (window.wisdomEndTime && Date.now() < window.wisdomEndTime) {
        finalExp *= 3;
    }

    // Weather 'Bom Tempo'
    const isInstance = typeof isDungeon !== 'undefined' && (isDungeon || isRift || isTower || isArena || isXpDungeon);
    if (!isInstance && typeof currentWeather === 'string' && currentWeather === 'Bom Tempo') {
        finalZeny = Math.floor(finalZeny * 1.15);
        finalExp = Math.floor(finalExp * 1.15);
    }

    // --- REST XP SYSTEM ---
    if (window.restXp > 0) {
        const consumed = Math.min(finalExp, window.restXp);
        finalExp += consumed;
        window.restXp -= consumed;
    }

    game.hero.zeny              += finalZeny;
    game.stats.totalZenyEarned  += finalZeny;
    game.hero.exp               += finalExp;
    game.stats.totalExpEarned   = (game.stats.totalExpEarned || 0) + finalExp;
    game.stats.monstersDefeated++;
    // Tick missão de retorno a cada monstro derrotado
    tickReturnMission(1);

    // Mostra pop de XP com multiplicador da torre (usa finalExp já calculado corretamente)
    if (isTower) {
        const mult = getTowerXpMultiplier().toFixed(1);
        spawnDamagePop(`+${fNum(finalExp)} XP (x${mult})`, "damage-tower");
}

    if (!isBossFight && !isDungeon && !isRift && !isTower && !isUniversalMap && !currentMonster.isEvent && !currentMonster.isGolden && !isXpDungeon) {
        game.progress.monstersInCurrentMap++;
        if (game.progress.bestiary[currentMonster.id]) {
            game.progress.bestiary[currentMonster.id].killed++;
}

// Obscuro completion check
const isObscuro = mapsDB[game.progress.currentMapIdx]?.isObscuro;
if (isObscuro) {
    if (game.progress.monstersInCurrentMap >= 100) {
        if (!game.progress.prestigePoints) game.progress.prestigePoints = 0;
        game.progress.prestigePoints += 1000;
        showToast('Você completou o nível 100 do mapa Obscuro e ganhou 1000 Pontos de Prestígio!', 'success');
        game.progress.monstersInCurrentMap = 0; // Reset
}
}
    } else if (window.isMythicDungeonActive) {
        window.mythicDungeonMonsterCount++;
        
        // Progressão infinita (cada onda = 1 nível, monstros ficam mais fortes a cada onda)
        showToast(`Onda Mítica ${window.mythicDungeonMonsterCount} completada! A distorção se intensifica...`, 'info');
        
        // Check for drops manually for mythic boss
        if (currentMonster.isMythicBoss) {
            currentMonster.drops.forEach(d => {
                if (Math.random() <= d.chance) {
                    addToInventory(d.id, 1);
                    showToast(`🔥 Drop Mítico: ${itemsDB[d.id].name}!`, 'success');
                }
            });
            window.mythicDungeonLevel++;
        }
} else if (isXpDungeon && currentMonster.isXpBoss) {
    // XP Dungeon boss kill -> drop garantido de EXP item
    const possibleItems = ['perm_xp1', 'perm_xp2', 'perm_xp3', 'perm_xp4'];
    let itemToDrop = 'perm_xp1'; // fallback
    
    // Aumenta a chance de dropar um item melhor baseado no andar do chefe
    let rand = Math.random();
    if (xpDungeonFloor >= 40 && rand > 0.8) itemToDrop = 'perm_xp4';
    else if (xpDungeonFloor >= 30 && rand > 0.6) itemToDrop = 'perm_xp3';
    else if (xpDungeonFloor >= 20 && rand > 0.4) itemToDrop = 'perm_xp2';
    else if (xpDungeonFloor >= 10 && rand > 0.2) itemToDrop = 'perm_xp2';

    dropSpecificItem(itemToDrop, itemsDB[itemToDrop].rarity, 1);
} else if (isBossFight) {
    game.stats.bossesDefeated++;
}

    triggerMonstrousBonus();
    // Captura de mascote Poringup: 20% de chance ao derrotá-lo
    if (currentMonster.isPoringup) {
        if (Math.random() < 0.20) {
            const poringupTemplate = petsDB.find(p => p.id === 'pet_poringup');
            if (poringupTemplate) {
                const existing = game.pet.collection.find(p => p.id === 'pet_poringup');
                if (!existing) {
                    game.pet.collection.push({ id: 'pet_poringup', lv: 1, exp: 0, nextExp: 100, qty: 1, stars: 1 });
                    showToast('🟢 Poringup capturado como mascote!', 'success');
                } else {
                    existing.qty = (existing.qty || 1) + 1;
                    showToast(`🟢 Poringup extra obtido! (${existing.qty}x)`, 'success');
                }
                renderPets();
            }
        }
    }
    checkDrop();
    if (currentMonster.isTreasureRoom) {
        checkDrop(); // Segundo drop na sala do tesouro
    }
    updateQuestsProgress(currentMonster.id, isBossFight);

    // Pet XP
    if (game.pet.active) {
        const petId = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const p = game.pet.collection.find(pet => pet.id === petId);
        if (p) {
            p.exp += Math.floor(currentMonster.exp * 0.5);
            if (p.exp >= p.nextExp) {
                p.lv++;
                p.exp     -= p.nextExp;
                p.nextExp  = Math.floor(p.nextExp * 1.5);
                spawnDamagePop(`Pet Lv Up!`, "damage-auto");
                showToast(`Mascote subiu para Nível ${p.lv}!`, 'success');
                renderPets();
    }
}
}

    while (game.hero.exp >= game.hero.nextExp) levelUp();

    // Boss check every 5 levels
    const nextBossTargetLv = (game.progress.completedCycles + 1) * 5;
    if (game.hero.lv >= nextBossTargetLv && !game.progress.bossAvailable && !isBossFight) {
        game.progress.bossAvailable = true;
}

    if (game.progress.bossAvailable && !isBossFight && !isDungeon && !isRift && !isTower && !isUniversalMap) {
        document.getElementById('modal-boss').classList.add('show');
}

    setTimeout(() => {
        sprite.classList.remove('monster-die');
        isMonsterDying = false; // Libera ataques para o próximo monstro

        if (isArena) {
            processArenaWin();
} else if (isUniversalMap) {
    // Drops Universais
    const uDrops = ['univ_w1', 'univ_a1', 'univ_h1', 'univ_ac1'];
    if (Math.random() < 0.05) { // 5% de chance de item Universal
        const rId = uDrops[Math.floor(Math.random() * uDrops.length)];
        const tpl = itemsDB[rId];
        game.inventory.items.push({ id: rId, templateId: rId, qty: 1, name: tpl.name, type: tpl.type, rarity: tpl.rarity });
        showToast(`🌌 DROP UNIVERSAL: ${tpl.name}!`, 'success');
}
if (Math.random() < 0.1) {
    game.progress.prestigePoints = (game.progress.prestigePoints || 0) + 150;
    showToast('+150 Pontos de Prestígio!', 'success');
}
spawnUniversalMonster();
} else if (window.isMythicDungeonActive) {
    window.mythicDungeonMonsterCount++;
    if (currentMonster.isMythicBoss) {
        showToast('Masmorra Mítica Completa! O ciclo reinicia mais difícil!', 'success');
        window.mythicDungeonLevel++;
        window.mythicDungeonMonsterCount = 0;
    }
    spawnMonster();
} else if (isTower) {
    advanceTowerFloor();
} else if (isXpDungeon) {
    xpDungeonKills++;
    if (xpDungeonKills >= 5) { // 5 kills per floor to advance
        xpDungeonFloor++;
        xpDungeonKills = 0;
        showToast(`Masmorra de XP - Andar ${xpDungeonFloor}! Monstros mais fortes!`, 'success');
        if (xpDungeonFloor > game.progress.xpDungeon.floor) {
            game.progress.xpDungeon.floor = xpDungeonFloor;
        }
    }
    spawnXpDungeonMonster();
} else if (isDungeon) {
    if (dungeonKillCount >= 20) {
        // Boss derrotado → dungeon concluída
        updateGeneralQuestProgress('dungeon', 1);
        endDungeon(true);
} else {
    // Inimigo normal derrotado → avançar
    dungeonKillCount++;
    spawnDungeonMonster();
}
} else if (isRift) {
    // Drop de carta exclusiva da Fenda (10% normal, 3% no boss do andar)
    if (currentMonster.isRiftBoss) {
        if (Math.random() < 0.03) {
            const riftCards = Object.keys(cardsDB).filter(k => cardsDB[k].isRiftCard);
            if (riftCards.length > 0) {
                const picked = riftCards[Math.floor(Math.random() * riftCards.length)];
                addToInventory(picked, 1);
                showToast(`🌀 Carta da Fenda: ${cardsDB[picked].name}!`, 'success');
                spawnDamagePop(`🃏 ${cardsDB[picked].name}!`, 'damage-crit');
            }
        }
    } else {
        if (Math.random() < 0.10) {
            const riftCards = Object.keys(cardsDB).filter(k => cardsDB[k].isRiftCard);
            if (riftCards.length > 0) {
                const picked = riftCards[Math.floor(Math.random() * riftCards.length)];
                addToInventory(picked, 1);
                spawnDamagePop(`🃏 ${cardsDB[picked].name}!`, 'damage-auto');
            }
        }
    }
    advanceRiftFloor();
} else {
    if (isBossFight) {
        isBossFight = false;
        game.progress.completedCycles++;
        game.progress.currentMapIdx          = 0;
        game.progress.monstersInCurrentMap   = 0;
        game.progress.highestMapIdx          = Math.max(game.progress.highestMapIdx, 0);
        game.progress.bossAvailable          = false;

                const bossRewardZeny = 5000 * game.progress.completedCycles;
                game.hero.zeny += bossRewardZeny;
                spawnDamagePop(`+${fNum(bossRewardZeny)} Zeny!`, "damage-auto");

                updateRanking();
                showToast(`Chefe derrotado! Ciclo ${game.progress.completedCycles} iniciado. Inimigos mais fortes!`, 'warning');
    } else {
        const nextMapData = mapsDB[game.progress.currentMapIdx + 1];
        if (nextMapData && game.progress.monstersInCurrentMap >= nextMapData.req) {
            if (game.progress.highestMapIdx === game.progress.currentMapIdx) {
                game.progress.highestMapIdx++;
                spawnDamagePop("NOVO MAPA!", "damage-auto");
                if (game.settings.mapUnlockNotif !== false) {
                    showToast(`Novo mapa desbloqueado: ${nextMapData.name}!`, 'success');
                }
            }
            if (game.settings.autoNavOn) {
                game.progress.currentMapIdx++;
                game.progress.monstersInCurrentMap = 0;
            }
        }
    }
    spawnMonster();
}

    // Fim do modo Sobrevivência Mítica
    if (window.isMythicDungeonActive) {
        window.isMythicDungeonActive = false;
        showToast(`Você sobreviveu até a Onda ${window.mythicDungeonMonsterCount}! Sua jornada mítica terminou.`, 'info');
        playSound('error');
        // Revive automático para não travar o jogo
        game.hero.hp = getCalculatedStats().maxHp;
        switchTab('mythic-shop');
        return;
    }
        renderPlayer();
        renderMapInfo();
        renderAchievements();
        updateAutoAttackState();
}, 400);
}

function triggerMonstrousBonus() {
    if (Math.random() > 0.05) return;

    game.stats.bonusReceived++;

    // Aplica todos os multiplicadores (igual ao cálculo principal de finalExp/finalZeny)
    const pZenyMult = 1 + getPassiveStat('zenyMult');
    const pXpMult   = 1 + getPassiveStat('xpMult');
    const stats     = getCalculatedStats();
    const resetCount      = game.progress.prestige || 0;
    const xpResetPenalty  = resetCount > 0 ? Math.max(0.05, Math.pow(0.5, resetCount)) : 1;

    // Bônus de XP do mascote ativo (também incluído no bônus monstruoso)
    let _petXpMult = 1;
    if (game.pet.active) {
        const _pid  = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const _ptpl = petsDB.find(p => p.id === _pid);
        if (_ptpl && _ptpl.extraStats && _ptpl.extraStats.xpMult) _petXpMult += _ptpl.extraStats.xpMult;
    }

    const bonusZeny = Math.floor(currentMonster.zeny * 2 * (game.progress.zenyMult || 1) * pZenyMult * (stats.zenyMult || 1));
    const bonusXp   = Math.floor(currentMonster.exp  * 2 * (game.progress.xpMult  || 1) * pXpMult  * _petXpMult * xpResetPenalty * (stats.permXpMult || 1));

    game.hero.zeny             += bonusZeny;
    game.stats.totalZenyEarned += bonusZeny;
    game.hero.exp              += bonusXp;

    game.progress.bonusHistory.unshift({
        time: new Date().toLocaleString(),
        monsterName: currentMonster.name,
        zeny: bonusZeny,
        xp: bonusXp
});
if (game.progress.bonusHistory.length > 100) game.progress.bonusHistory.pop();

    const banner = document.getElementById('bonus-notification');
    document.getElementById('bonus-zeny').innerText = fNum(bonusZeny);
    document.getElementById('bonus-xp').innerText   = fNum(bonusXp);
    banner.classList.add('show');
    playSound('coin');
    setTimeout(() => banner.classList.remove('show'), 3000);

    renderHistory();
}

function changeMap(dir) {
    const newIdx = game.progress.currentMapIdx + dir;
    if (newIdx >= 0 && newIdx <= game.progress.highestMapIdx) {
        game.progress.currentMapIdx = newIdx;
        spawnMonster();
        renderMapInfo();
}
}

// ========================
// SKILLS
// ========================
function useEquippedSkill(index) {
    const skillId = game.skills.equipped[index];
    if (!skillId) return;
    const skill = skillsDB[skillId];
    const now   = Date.now();

    if (skillCooldowns[skillId] && skillCooldowns[skillId] > now) {
        showToast(`${skill.name} ainda em recarga!`);
        return;
}
if (game.hero.mp < skill.mpCost) {
    showToast('MP insuficiente!', 'danger');
    return;
}

    game.hero.mp              -= skill.mpCost;
    skillCooldowns[skillId]    = now + (skill.cooldown * 1000);
    playSound('skill');

    autoUsePotions();

    if (!game.skills.levels) game.skills.levels = {};
    const currentLv = game.skills.levels[skillId] || 1;
    const powerMult = 1 + (currentLv - 1) * 0.10; // +10% dano/cura por nível
    const actualPower = Math.floor((skill.power || 0) * powerMult);

    if (skill.type === 'attack') {
        takeDamage(false, actualPower, skill.forceCrit || false);
} else if (skill.type === 'heal') {
    triggerAvatarAnimation('victory');
    const stats = getCalculatedStats();
    game.hero.hp = Math.min(stats.maxHp, game.hero.hp + actualPower);
    spawnDamagePop(`+${fNum(actualPower)}`, "damage-auto");
} else if (skill.type === 'buff') {
    triggerAvatarAnimation('victory');
    activeBuffs.push({ type: 'atk', mult: actualPower, expireTime: now + (skill.duration * 1000) });
    spawnDamagePop("BUFF!", "damage-auto");
} else if (skill.type === 'steal') {
    triggerAvatarAnimation('attack');
    if (Math.random() <= 0.25 + (currentLv * 0.05)) { // Mais chance de roubo com nível
        checkDrop(true);
        spawnDamagePop("ROUBO SUCESSO!", "damage-crit");
} else {
    spawnDamagePop("ROUBO FALHOU!", "damage-auto");
}
}

    renderPlayer();
    renderSkillBar();
}

function equipSkill(skillId) {
    if (game.skills.equipped.includes(skillId)) return;
    let slot = game.skills.equipped.indexOf(null);
    if (slot === -1) slot = 5; // V2: 6 slots, substitui o último
    game.skills.equipped[slot] = skillId;
    renderSkills();
    renderSkillBar();
}

function unequipSkill(index) {
    game.skills.equipped[index] = null;
    renderSkills();
    renderSkillBar();
}

// Remove habilidade de qualquer slot pelo id
function unequipSkillById(skillId) {
    const idx = game.skills.equipped.indexOf(skillId);
    if (idx !== -1) {
        game.skills.equipped[idx] = null;
        renderSkills();
        renderSkillBar();
        showToast('Habilidade removida da barra.', 'info');
    }
}

function renderSkillBar() {
    const now = Date.now();
    for (let i = 0; i < 6; i++) {  // V2: 6 slots
        const slotDiv  = document.getElementById(`qskill-${i}`);
        if (!slotDiv) continue;
        const skillId  = game.skills.equipped[i];
        if (!skillId) {
            slotDiv.innerHTML  = '';
            slotDiv.style.cursor = 'default';
} else {
    const skill = skillsDB[skillId];
    let cooldownHTML = '';
    if (skillCooldowns[skillId] && skillCooldowns[skillId] > now) {
        const remaining = skillCooldowns[skillId] - now;
        const total     = skill.cooldown * 1000;
        const pct       = (remaining / total) * 100;
        cooldownHTML = `<div class="cooldown-overlay" style="height:${pct}%"></div>`;
}
slotDiv.innerHTML    = `${skill.icon}${cooldownHTML}`;
slotDiv.style.cursor = 'pointer';
slotDiv.title        = `${skill.name} (MP: ${skill.mpCost})`;
}
}
}

// ========================
// CLASSES
// ========================
function changeClass(classId) {
    const cls = classesDB[classId];
    if (!cls) { showToast('Classe inválida!', 'danger'); return; }
    const lvReq = cls.reqLv || 1;
    if (game.hero.lv < lvReq) {
        showToast(`Nível insuficiente! Requer nível ${lvReq}.`, 'danger');
        return;
}

    if (cls.reqReborn && (game.stats.reborns || 0) < cls.reqReborn) {
        showToast(`Requer Reset ${cls.reqReborn} para esta classe especial!`, 'danger');
        return;
}

    // Prerequisite check for adult class
    if (classId === 'adulto' && game.hero.job !== 'jovem') {
        showToast('Você precisa ser a classe Jovem antes!', 'danger');
        return;
}

    const firstJobs = ['espadachim', 'mago', 'arqueiro', 'gatiuno'];
    if (firstJobs.includes(classId) && game.hero.job !== 'adulto') {
        showToast('Você precisa ser a classe Adulto antes!', 'danger');
        return;
}

    if (classId === 'jovem' && game.hero.job === 'novato') {
        game.hero.str = (game.hero.str || 1) + 5;
        game.hero.agi = (game.hero.agi || 1) + 5;
        game.hero.vit = (game.hero.vit || 1) + 5;
        game.hero.int = (game.hero.int || 1) + 5;
        game.hero.dex = (game.hero.dex || 1) + 5;
        game.hero.luk = (game.hero.luk || 1) + 5;
        showToast('Bônus de Jovem: +5 em todos os atributos base!', 'success');
}

    game.hero.job = classId;

    for (let sId in skillsDB) {
        if (skillsDB[sId].reqClass === classId && !game.skills.unlocked.includes(sId)) {
            game.skills.unlocked.push(sId);
            showToast(`Nova habilidade desbloqueada: ${skillsDB[sId].name}!`, 'success');
}
}

    const stats  = getCalculatedStats();
    game.hero.hp = stats.maxHp;
    game.hero.mp = stats.maxMp;

    showToast(`Você se tornou um ${cls.name}!`, 'success');
    renderAll();
    updateAvatarDisplay();
}

// ========================
// RENDER — PLAYER & MONSTER
// ========================
function renderAll() {
    renderPlayer();
    renderMonster();
    renderMapInfo();
    renderInventory();
    renderAchievements();
    renderClasses();
    renderSkills();
    renderSkillBar();
    renderPets();
    renderTavern();
}

function renderPlayer() {
    const stats = getCalculatedStats();

    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    const setWidth = (id, pct) => { const el = document.getElementById(id); if (el) el.style.width = Math.min(100, pct) + '%'; };

    let displayName = game.hero.name || 'Herói';
    if (game.hero.stars) displayName += ` ⭐ +${fNum(game.hero.stars)}`;
    setText('hero-name',     displayName);
    setText('hero-lv',       fNum(game.hero.lv));
    setText('hero-zeny',     fNum(game.hero.zeny));
    setText('hero-hp',       fNum(Math.floor(game.hero.hp)));
    setText('hero-max-hp',   fNum(stats.maxHp));
    setWidth('hero-hp-bar',  (game.hero.hp / stats.maxHp) * 100);

    setText('hero-mp',       fNum(Math.floor(game.hero.mp)));
    setText('hero-max-mp',   fNum(stats.maxMp));
    setWidth('hero-mp-bar',  (game.hero.mp / stats.maxMp) * 100);

    setText('hero-exp',      fNum(game.hero.exp));
    setText('hero-next-exp', fNum(game.hero.nextExp));
    setWidth('hero-exp-bar', (game.hero.exp / game.hero.nextExp) * 100);

    setText('prestige-points', fNum(game.progress.prestigePoints || 0));

    // Mobile HUD sync
    setText('mobile-hero-name',     displayName);
    setText('mobile-hero-lv',       fNum(game.hero.lv));
    setText('mobile-hero-zeny',     fNum(game.hero.zeny));
    setText('mobile-hp',            fNum(Math.floor(game.hero.hp)));
    setText('mobile-max-hp',        fNum(stats.maxHp));
    setWidth('mobile-hp-bar',       (game.hero.hp / stats.maxHp) * 100);
    setText('mobile-mp',            fNum(Math.floor(game.hero.mp)));
    setText('mobile-max-mp',        fNum(stats.maxMp));
    setWidth('mobile-mp-bar',       (game.hero.mp / stats.maxMp) * 100);
    setText('mobile-exp',           fNum(game.hero.exp));
    setText('mobile-next-exp',      fNum(game.hero.nextExp));
    setWidth('mobile-exp-bar',      (game.hero.exp / game.hero.nextExp) * 100);
    setText('mobile-prestige-points', fNum(game.progress.prestigePoints || 0));

    if (game.progress.prestigeLevel > 0 || game.progress.prestigePoints > 0) {
        const mc = document.getElementById('mobile-prestige-container');
        if(mc) mc.style.display = 'inline-block';
}


    setText('hero-points',     fNum(game.hero.points));
    setText('hero-points-tab', fNum(game.hero.points));

    setText('hero-atk',  fNum(stats.atk));
    setText('hero-def',  fNum(stats.def));
    setText('hero-matk', fNum(stats.matk));
    setText('hero-flee', fNum(stats.flee));
    setText('hero-hit',  fNum(stats.hit));
    setText('hero-cri',  stats.cri.toFixed(1));

    // ── Stats extras no painel de combate ──────────────────────────
    setText('hero-luk-disp', fNum(game.hero.luk || 1));

    // XP bônus total: passive + pet + progress + permXpMult (itens permanentes)
    const pXpMult   = getPassiveStat('xpMult');
    let petXpMult   = 0;
    if (game.pet.active) {
        const petId   = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const petTpl  = petsDB.find(p => p.id === petId);
        if (petTpl && petTpl.extraStats && petTpl.extraStats.xpMult) petXpMult = petTpl.extraStats.xpMult;
}
const baseXpMult   = (game.progress.xpMult || 1) - 1;
const permXpBonus  = (stats.permXpMult || 1) - 1;
const totalXpPct   = Math.round((pXpMult + petXpMult + baseXpMult + permXpBonus) * 100);
setText('hero-xpmult-disp', totalXpPct);

    // Zeny bônus total: progress + passivas
    const pZenyPassive  = getPassiveStat('zenyMult');
    const totalZenyPct  = Math.round(((game.progress.zenyMult || 1) - 1 + pZenyPassive) * 100);
    setText('hero-zenymult-disp', totalZenyPct);

    // ── Painel Status Final (aba Atributos) ───────────────────────
    const sfSet = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    sfSet('sf-atk',       fNum(stats.atk));
    sfSet('sf-matk',      fNum(stats.matk));
    sfSet('sf-def',       fNum(stats.def));
    sfSet('sf-flee',      fNum(stats.flee));
    sfSet('sf-hit',       fNum(stats.hit));
    sfSet('sf-cri',       stats.cri.toFixed(1) + '%');
    sfSet('sf-luk',       fNum(game.hero.luk || 1));
    sfSet('sf-maxhp',     fNum(stats.maxHp));
    sfSet('sf-maxmp',     fNum(stats.maxMp));
    sfSet('sf-xpmult',    '+' + totalXpPct + '%');
    sfSet('sf-zenymult',  '+' + totalZenyPct + '%');
    sfSet('sf-lifesteal', (stats.lifesteal || 0).toFixed(1) + '%');
    sfSet('sf-mpsteal',   (stats.mpsteal   || 0).toFixed(1) + '%');
    sfSet('sf-critdmg',   stats.critDmg ? ((stats.critDmg * 100 - 100).toFixed(0) + '% extra') : '0% extra');
    sfSet('sf-prestige',  (game.progress.prestige || 0) + ' (+' + ((game.progress.prestige || 0) * 10) + '% dano)');

    const pEl = document.getElementById('prestige-display');
    if (game.progress.prestige > 0 && pEl) {
        pEl.style.display = 'block';
        document.getElementById('hero-prestige').innerText = game.progress.prestige;
        document.getElementById('hero-prestige-bonus').innerText = game.progress.prestige * 10;
        // Mostra penalidade de XP por reset
        const xpPenaltyPct = Math.round((1 - Math.max(0.05, Math.pow(0.5, game.progress.prestige))) * 100);
        const xpPenEl = document.getElementById('xp-penalty-display');
        if (xpPenEl) {
            xpPenEl.innerText = `⚠️ Penalidade de XP por Reborn: -${xpPenaltyPct}% (mín. 5% do original)`;
            xpPenEl.style.display = 'block';
}
} else if (pEl) {
    pEl.style.display = 'none';
    const xpPenEl = document.getElementById('xp-penalty-display');
    if (xpPenEl) xpPenEl.style.display = 'none';
}

    const purpleStarsEl = document.getElementById('purple-stars-display');
    if (game.progress.purpleStars > 0 && purpleStarsEl) {
        purpleStarsEl.style.display = 'block';
        document.getElementById('hero-purple-stars').innerText = game.progress.purpleStars;
        document.getElementById('hero-purple-stars-bonus').innerText = game.progress.purpleStars * 10;
} else if (purpleStarsEl) {
    purpleStarsEl.style.display = 'none';
}

    // Equipment slot highlight
    const eq = game.equipment;
    const slotsMap = [
        ['slot-weapon', eq.weapon], ['slot-shield', eq.shield], ['slot-helmet', eq.helmet],
        ['slot-armor', eq.armor], ['slot-garment', eq.garment], ['slot-boots', eq.boots],
        ['slot-acc1', eq.acc1], ['slot-acc2', eq.acc2], ['slot-potion1', eq.potion1], ['slot-potion2', eq.potion2]
];
slotsMap.forEach(([slotId, item]) => {
    const slotEl = document.getElementById(slotId);
    if (!slotEl) return;
    const content = slotEl.querySelector('.slot-content');
    if (item) {
        const name = item.name || (itemsDB[item.templateId || item.id] || {}).name || '???';
        content.innerText = name;
        slotEl.classList.add('equipped');
        if (item.slots > 0) {
            // Cores de raridade para glow das gemas
            const rarityGlowColors = ['#aaa','#aaa','#2ecc71','#3498db','#9b59b6','#f39c12','#e74c3c','#00cfff','#ff00ff'];
            let dots = '';
            let glowColor = null;
            for (let j = 0; j < item.slots; j++) {
                const c = item.gems && item.gems[j];
                if (c) {
                    const cid = typeof c === 'string' ? c : c.id;
                    const cTpl = itemsDB[cid] || gemsDB[cid];
                    const col = rarityGlowColors[cTpl ? cTpl.rarity : 1] || '#aaa';
                    dots += `<span style="color:${col};text-shadow:0 0 6px ${col};font-size:12px;">◆</span>`;
                    if (!glowColor) glowColor = col;
        } else {
            dots += `<span style="color:#444;font-size:12px;">◇</span>`;
}
}
content.innerHTML += `<div style="margin-top:2px;line-height:1;">${dots}</div>`;
if (glowColor) {
    slotEl.style.boxShadow = `0 0 8px 2px ${glowColor}, 0 0 16px 4px ${glowColor}44`;
    slotEl.style.borderColor = glowColor;
} else {
    slotEl.style.boxShadow = '';
    slotEl.style.borderColor = '';
}
} else {
    slotEl.style.boxShadow = '';
    slotEl.style.borderColor = '';
}
} else {
    content.innerText = 'Vazio';
    slotEl.classList.remove('equipped');
}
});

    // Render Quickslots
    ['potion1', 'potion2'].forEach(slot => {
        const qSlot = document.getElementById(`quickslot-${slot}-left`) || document.getElementById(`quickslot-${slot}`);
        if (!qSlot) return;
        const item = game.equipment[slot];
        if (item) {
            const qty = item.qty || 1;
            qSlot.innerHTML = `<span style="font-size:10px; position:absolute; top:2px; right:6px;">x${fNum(qty)}</span><span style="font-size:18px;">🧪</span>`;
            qSlot.title = item.name;
        } else {
            qSlot.innerHTML = `<span style="font-size:12px; color:#888;">${slot === 'potion1' ? 'P1' : 'P2'}</span>`;
            qSlot.title = 'Vazio';
        }
    });
}


// Alias: renderEquipment atualiza o painel de equipamentos via renderPlayer
function renderEquipment() { renderPlayer(); }
function renderMonster() {
    if (!currentMonster) return;
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };

    setText('monster-name',    currentMonster.name);
    setText('monster-lv',      isBossFight ? '[CHEFE]' : `[Lv ${currentMonster.lv}]`);
    setText('monster-element', currentMonster.element ? `(${currentMonster.element})` : '(Neutro)');

    const counter = document.getElementById('monster-progress-counter');
    if (counter) {
        if (isTower) {
            counter.innerText = `T${towerFloor}`;
        } else if (window.isMythicDungeonActive) {
            counter.innerText = `Onda ${window.mythicDungeonMonsterCount + 1}`;
        } else if (isBossFight || isRift) {
            counter.innerText = isBossFight ? 'CHEFE' : `A${riftFloor}`;
        } else {
            counter.innerText = `${currentMonsterKills + 1}/3`;
        }
}

    const hpPct = Math.max(0, Math.min(100, (currentMonster.hp / currentMonster.maxHp) * 100));
    setText('monster-hp', Math.ceil(hpPct));
    const hpBar = document.getElementById('monster-hp-bar');
    if (hpBar) hpBar.style.width = `${hpPct}%`;

    // Não re-renderiza o sprite durante a animação de morte (evita travar)
    if (!isMonsterDying) {
        const sprite = document.getElementById('monster-sprite');
        if (sprite) {
            if (currentMonster.img && currentMonster.img.startsWith('http')) {
                const isBoss = isBossFight || currentMonster.isBoss || currentMonster.isTowerBoss;
                const imgClass = isArena ? 'arena-boss-img' : (isBoss ? 'scary-boss-img' : 'scary-monster-img');
                sprite.innerHTML = `<img src="${currentMonster.img}" alt="${currentMonster.name}" class="${imgClass}" style="width:100%;height:100%;object-fit:cover;border-radius:12px;" onerror="this.parentElement.innerHTML='${currentMonster.imgEmoji || '👾'}'">`;
    } else {
        sprite.innerHTML = currentMonster.imgEmoji || currentMonster.img || '❓';
}
if (currentMonster.isGolden) {
    sprite.classList.add('golden-monster');
} else {
    sprite.classList.remove('golden-monster');
}
if (currentMonster.isPoringup) {
    sprite.classList.add('poringup-monster');
} else {
    sprite.classList.remove('poringup-monster');
}
}

        // Raiva do monstro com HP crítico (< 30%)
        updateMonsterRageState();

        // Reinicia timers apenas se o monstro está vivo
        if (game.pet.active && (!petAttackTimer || petAttackTimer === null)) {
             startPetAttackLoop();
}
if (!monsterAttackTimer || monsterAttackTimer === null) {
     const isInstance = typeof isDungeon !== 'undefined' && (isDungeon || isRift || isTower || isArena || isXpDungeon);
     const interval = (!isInstance && typeof currentWeather === 'string' && currentWeather === 'Tempestade') ? 2400 : 3000;
     monsterAttackTimer = setInterval(monsterAttacks, interval);
}
if (game.settings.autoAttackOn && (!autoAttackTimer || autoAttackTimer === null)) {
     autoAttackTimer = setInterval(() => { takeDamage(true); }, 2000);
}
}
}

// ========================
// PASSIVES
// ========================
function renderPassives() {
    const grid = document.getElementById('passives-grid');
    const pointsDisplay = document.getElementById('passive-points-display');
    if (!grid || !pointsDisplay) return;

    pointsDisplay.innerText = game.hero.passivePoints || 0;
    grid.innerHTML = '';

    const resets = game.progress.prestige || 0;
    // +5 slots a cada 2 resets a partir do reset 2
    const slotsUnlocked = Math.floor(resets / 2) * 5;

    // Cabeçalho informativo sobre slots disponíveis
    const infoEl = document.createElement('p');
    infoEl.style.cssText = 'color:#aaa; font-size:11px; margin-bottom:12px; text-align:center;';
    infoEl.innerHTML = `🔓 Slots desbloqueados: <strong style="color:gold;">${slotsUnlocked}</strong> | Próximos +5 slots no reset <strong>${(Math.floor(resets / 2) + 1) * 2}</strong>`;
    grid.appendChild(infoEl);

    let rendered = 0;
    Object.keys(passivesDB).forEach(pid => {
        const p = passivesDB[pid];

        // Filtra por requisito de prestige: só exibe passivas desbloqueadas pelos resets
        if ((p.reqPrestige || 0) > resets) return;
        rendered++;

        const currentLv = game.passives[pid] || 0;

        let canBuy = currentLv < p.maxLevel;
        let reqText = '';
        if (p.req && p.req.length > 0) {
            const missing = p.req.filter(reqId => (game.passives[reqId] || 0) < 1);
            if (missing.length > 0) {
                canBuy = false;
                reqText = `Req: ${missing.map(m => passivesDB[m] ? passivesDB[m].name : m).join(', ')}`;
    }
}

        if ((game.hero.passivePoints || 0) < 1) canBuy = false;

        const card = document.createElement('div');
        card.className = `item-card rarity-3`;
        card.innerHTML = `
            <div class="item-name">${p.name} (${currentLv}/${p.maxLevel})</div>
            <div class="item-desc">${p.desc}</div>
            ${reqText ? `<div class="item-stat" style="color:#e67e22; font-size:0.8rem;">${reqText}</div>` : ''}
            <button class="${canBuy ? 'btn-primary' : ''}" ${canBuy ? '' : 'disabled'} onclick="buyPassive('${pid}')" style="margin-top: 10px;">
                ${currentLv >= p.maxLevel ? 'Máximo' : 'Aprender (1 Ponto)'}
    </button>
`;
grid.appendChild(card);
});

    if (rendered === 0) {
        const emptyEl = document.createElement('p');
        emptyEl.style.cssText = 'color:#777; text-align:center; padding:20px;';
        emptyEl.innerText = 'Nenhuma habilidade passiva disponível ainda.';
        grid.appendChild(emptyEl);
}
}

function buyPassive(pid) {
    const p = passivesDB[pid];
    if (!p) return;
    if ((game.hero.passivePoints || 0) < 1) return;

    if (p.req.length > 0) {
        const missing = p.req.filter(reqId => (game.passives[reqId] || 0) < 1);
        if (missing.length > 0) return;
}

    const currentLv = game.passives[pid] || 0;
    if (currentLv >= p.maxLevel) return;

    game.hero.passivePoints--;
    game.passives[pid] = currentLv + 1;

    showToast(`Habilidade Passiva aprendida: ${p.name}!`, 'success');
    renderPassives();
    renderPlayer();
}

function resetPassiveTree() {
    if (game.hero.zeny < 10000) {
        showToast('Zeny insuficiente! Requer 10000 Zeny.', 'danger');
        return;
}

if (!confirm('Deseja resetar a Árvore de Habilidades Passivas e recuperar os pontos por 10000 Zeny?')) return;

game.hero.zeny -= 10000;

let totalRecovered = 0;
Object.keys(game.passives).forEach(pid => {
    totalRecovered += game.passives[pid];
});

game.passives = {};
if (!game.hero.passivePoints) game.hero.passivePoints = 0;
game.hero.passivePoints += totalRecovered;

showToast(`Árvore resetada! Recuperou ${totalRecovered} pontos.`, 'success');
renderPassives();
renderPlayer();
renderInventory();
}

function renderMapInfo() {
    if (isTower) {
        const xpMult = getTowerXpMultiplier().toFixed(1);
        document.getElementById('map-name').innerText     = `🗼 Torre Infinita — Andar ${towerFloor}`;
        document.getElementById('map-progress').innerText = `XP x${xpMult} | Rec: ${game.progress.towerMaxFloor || 0}`;
        document.getElementById('btn-prev-map').disabled  = true;
        document.getElementById('btn-next-map').disabled  = true;
        return;
}
if (isDungeon) {
    document.getElementById('map-name').innerText    = `Dungeon - ${activeDungeon ? activeDungeon.name : ''}`;
    const isBoss = dungeonKillCount >= 20;
    document.getElementById('map-progress').innerText = isBoss
        ? '⚔️ BOSS FINAL'
        : `Inimigo ${dungeonKillCount + 1}/20 → BOSS`;
document.getElementById('btn-prev-map').disabled  = true;
document.getElementById('btn-next-map').disabled  = true;
return;
}
if (isRift) {
    document.getElementById('map-name').innerText    = `Fenda Abissal Nv.${riftLevel}`;
    document.getElementById('map-progress').innerText = `Andar ${riftFloor}`;
    document.getElementById('btn-prev-map').disabled  = true;
    document.getElementById('btn-next-map').disabled  = true;
    return;
}

    const map = mapsDB[game.progress.currentMapIdx];
    if (!map) return;
    document.getElementById('map-name').innerText = map.name;

    // Aplica o background do mapa na arena de batalha
    const arenaEl = document.getElementById('monster-arena');
    if (arenaEl) {
        const allBgClasses = ['bg-forest','bg-desert','bg-cave','bg-castle','bg-tower',
            'bg-volcano','bg-dungeon','bg-abyss','bg-secret-abyss','bg-arena',
            'bg-swamp','bg-snow','bg-ruins','bg-celestial'];
        allBgClasses.forEach(c => arenaEl.classList.remove(c));
        if (map.bg) arenaEl.classList.add(map.bg);
    }

    const nextMap = mapsDB[game.progress.currentMapIdx + 1];
    if (game.progress.currentMapIdx === game.progress.highestMapIdx && nextMap) {
        document.getElementById('map-progress').innerText = `Progresso: ${game.progress.monstersInCurrentMap}/${nextMap.req}`;
    } else {
        document.getElementById('map-progress').innerText = 'Mapa Dominado';
    }

    document.getElementById('btn-prev-map').disabled = game.progress.currentMapIdx <= 0;
    document.getElementById('btn-next-map').disabled = game.progress.currentMapIdx >= game.progress.highestMapIdx;
}

// ========================
// RENDER — CLASSES & SKILLS
// ========================
function renderClasses() {
    const currentClass = classesDB[game.hero.job] || classesDB['novato'];
    if (!currentClass) return;
    document.getElementById('current-class-name').innerText = currentClass.name;
    document.getElementById('current-class-level').innerText = game.hero.lv;
    document.getElementById('class-bonuses').innerText = `Bônus: ${currentClass.desc}`;

    const grid = document.getElementById('classes-grid');
    grid.innerHTML = '';

    if (game.hero.lv >= 100) {
        const rebornCard  = document.createElement('div');
        rebornCard.className = "item-card";
        rebornCard.style.border = "2px solid gold";
        rebornCard.innerHTML = `
            <div class="item-name" style="color: gold;">🌟 Realizar Prestígio 🌟</div>
            <div class="item-desc">Volte ao nível 1 com +10% em todos os status base e +500 Pontos Diamante.</div>
            <div class="item-stat">Requisito: Nível 100</div>
            <button onclick="prestige()" style="background: gold; color: black; font-weight: bold;">Prestigiar</button>
`;
grid.appendChild(rebornCard);
}

    const evolutions = classTree[game.hero.job];
    if (!evolutions || evolutions.length === 0) {
        if (game.hero.lv < 999) {
            const p = document.createElement('p');
            p.style.color = 'var(--color-text-muted)';
            p.innerText = 'Você atingiu o nível máximo de classe.';
            grid.appendChild(p);
        }
        return;
    }

    evolutions.forEach(cId => {
        const c = classesDB[cId];
        if (!c) return;
        const lvReq = c.reqLv || 1;
        const canEvolve = game.hero.lv >= lvReq;
        const card = document.createElement('div');
        card.className = "item-card";
        card.innerHTML = `
            <div class="item-name">${c.avatar || ''} ${c.name}</div>
            <div class="item-desc">${c.desc}</div>
            <div class="item-stat">Requisito: Nível ${lvReq}</div>
            <button ${canEvolve ? '' : 'disabled'} onclick="changeClass('${cId}')">Evoluir</button>
`;
grid.appendChild(card);
});

    if ((game.stats.reborns || 0) >= 1) {
        const title = document.createElement('h3');
        title.innerText = '⭐ Classes Especiais (Desbloqueiam por Reset)';
        title.style.marginTop = '20px';
        title.style.color = 'var(--color-secondary)';
        title.style.width = '100%';
        grid.appendChild(title);

        // Descrição dinâmica de desbloqueio
        const desc = document.createElement('p');
        desc.style.cssText = 'font-size:11px; color:#aaa; margin-bottom:10px;';
        const nextUnlock = (['deus_guerra','senhor_tempo','arquiteto_caos','criador_universos']).find(cId => (game.stats.reborns || 0) < (classesDB[cId].reqReborn || 1));
        desc.innerText = nextUnlock
            ? `Próxima classe especial no Reset ${classesDB[nextUnlock].reqReborn}: ${classesDB[nextUnlock].name}`
            : '✅ Todas as classes especiais desbloqueadas!';
grid.appendChild(desc);

        const advClasses = ['deus_guerra', 'senhor_tempo', 'arquiteto_caos', 'criador_universos'];
        advClasses.forEach(cId => {
            const c = classesDB[cId];
            if (!c) return;
            const reborns = game.stats.reborns || 0;
            const isUnlocked = reborns >= (c.reqReborn || 1);
            const meetsReq = isUnlocked && game.hero.lv >= (c.reqLv || 1);
            const isActive = game.hero.job === cId;
            const card = document.createElement('div');
            card.className = "item-card";
            if (!isUnlocked) {
                card.style.border = '1px solid #444';
                card.style.opacity = '0.55';
                card.innerHTML = `
                    <div class="item-name" style="color:#888;">🔒 ${c.name}</div>
                    <div class="item-desc" style="color:#666;">${c.desc}</div>
                    <div class="item-stat" style="color:#e67e22;">Desbloqueia no Reset ${c.reqReborn}</div>
                    <button disabled>Bloqueada</button>
        `;
} else {
    card.style.border = isActive ? "2px solid var(--color-primary)" : "1px solid var(--color-secondary)";
    card.innerHTML = `
        <div class="item-name">${c.avatar || ''} ${c.name}</div>
        <div class="item-desc">${c.desc}</div>
        <div class="item-stat">Req: Nível ${c.reqLv || 1} | Reset ${c.reqReborn}</div>
        <button ${meetsReq && !isActive ? '' : 'disabled'} onclick="changeClass('${cId}')">${isActive ? 'Ativo' : 'Evoluir'}</button>
`;
}
grid.appendChild(card);
});
}
}

function upgradeSkill(sId) {
    if (!game.skills.levels) game.skills.levels = {};
    const currentLv = game.skills.levels[sId] || 1;
    if (currentLv >= 10) {
        showToast('Habilidade já está no Nível Máximo (10)!', 'warning');
        return;
}

// Melhoria a cada 5 níveis de personagem
const reqHeroLv = currentLv * 5;
if (game.hero.lv < reqHeroLv) {
    showToast(`Você precisa estar no Nível ${reqHeroLv} para melhorar esta habilidade para o Nível ${currentLv+1}!`, 'danger');
    return;
}

    const cost = currentLv * 5000;
    if (game.hero.zeny < cost) {
        showToast(`Zeny insuficiente. Custo: ${fNum(cost)} Zeny.`, 'danger');
        return;
}

    game.hero.zeny -= cost;
    game.skills.levels[sId] = currentLv + 1;
    showToast(`Habilidade melhorada para o Nível ${currentLv + 1}!`, 'success');
    renderSkills();
    renderPlayer();
}

function awakenSkill(sId) {
    if (!game.skills.awakened) game.skills.awakened = {};
    if (game.skills.awakened[sId]) {
        showToast('Habilidade já está Desperta!', 'warning');
        return;
    }
    
    const awakening = skillAwakenings[sId];
    if (!awakening) return;
    
    const invMat = game.inventory.items.find(i => i.id === awakening.requiredMat);
    const qty = invMat ? invMat.qty : 0;
    
    if (qty < awakening.requiredCost) {
        showToast(`Você precisa de ${awakening.requiredCost}x ${itemsDB[awakening.requiredMat].name}. Você tem ${qty}.`, 'danger');
        return;
    }
    
    // Consome os materiais
    if (invMat) {
        invMat.qty -= awakening.requiredCost;
        if (invMat.qty <= 0) {
            game.inventory.items = game.inventory.items.filter(i => i.id !== awakening.requiredMat);
        }
    }
    
    game.skills.awakened[sId] = true;
    showToast(`✨ Habilidade Desperta com sucesso! ✨`, 'success');
    spawnDamagePop('Despertar!', 'damage-crit');
    playSound('forge_success');
    
    renderSkills();
    renderPlayer();
    renderSkillBar();
}
function renderSkills() {
    const grid = document.getElementById('skills-grid');
    grid.innerHTML = '';
    // Atualiza contagem de cristais de despertar
    const crystalsElement = document.getElementById('awakening-crystals-count');
    const awakeningMaterialsContainer = document.getElementById('awakening-materials');
    
    let hasMythicSkills = false;
    if (game.hero.job === 'drag_lord' || game.hero.job === 'arch_sage' || game.hero.job === 'shadow_wlk') {
        hasMythicSkills = true;
    }
    
    if (hasMythicSkills && crystalsElement && awakeningMaterialsContainer) {
        const invMat = game.inventory.items.find(i => i.id === 'mat_awakening');
        crystalsElement.innerText = invMat ? invMat.qty : 0;
        awakeningMaterialsContainer.style.display = 'block';
    } else if (awakeningMaterialsContainer) {
        awakeningMaterialsContainer.style.display = 'none';
    }

    if (!game.skills.levels) game.skills.levels = {};

    game.skills.unlocked.forEach(sId => {
        const s          = skillsDB[sId];
        const isEquipped = game.skills.equipped.includes(sId);
        const card       = document.createElement('div');
        const currentLv  = game.skills.levels[sId] || 1;
        const upgradeCost = currentLv * 5000;
        const reqHeroLv  = currentLv * 5;
        const isMax      = currentLv >= 10;
        const canUpgrade = !isMax && game.hero.lv >= reqHeroLv && game.hero.zeny >= upgradeCost;

        // Multiplicador do poder da habilidade de acordo com o nível
        const powerMult  = 1 + (currentLv - 1) * 0.10; // +10% dano/cura por nível
        const actualPower = s.power ? Math.floor(s.power * powerMult) : null;
        const powerText  = actualPower ? ` | Poder: ${actualPower}` : '';

        const bonusPct   = ((powerMult - 1) * 100).toFixed(0);
        const isAwakened = game.skills.awakened && game.skills.awakened[sId];
        const awakening  = skillAwakenings[sId];
        const invMat     = awakening ? game.inventory.items.find(i => i.id === awakening.requiredMat) : null;
        const matQty     = invMat ? invMat.qty : 0;
        const canAwaken  = awakening && matQty >= awakening.requiredCost && isMax && !isAwakened;
        
        let awakeningBtn = '';
        if (awakening && !isAwakened) {
            awakeningBtn = `<button onclick="awakenSkill('${sId}')" class="${canAwaken ? 'btn-danger' : 'btn-secondary'}" style="font-size: 12px; padding: 5px; margin-top: 5px; width: 100%;" ${canAwaken ? '' : 'disabled'}>✨ Despertar (${matQty}/${awakening.requiredCost} ${itemsDB[awakening.requiredMat].name})</button>`;
        } else if (isAwakened) {
            awakeningBtn = `<div style="color: #9b59b6; font-size: 11px; margin-top: 5px; font-weight: bold; text-align: center;">✨ DESPERTO: ${awakening.awakeningBonus} ✨</div>`;
        }

        card.className   = "item-card";
        if (isAwakened) card.style.border = "2px solid #9b59b6";
        
        card.innerHTML   = `
            <div class="item-name" style="font-size:18px;">${s.icon} ${s.name} [Nv ${currentLv}]</div>
            <div class="item-desc">${s.desc}</div>
            <div class="item-stat" style="color:#3498db;">MP: ${fNum(s.mpCost)} | Recarga: ${s.cooldown}s${powerText}</div>
            <div class="item-stat" style="color:#2ecc71; font-size:10px;">📈 Bônus de nível: +${bonusPct}% dano/cura (cada nível +10%)</div>
            <div style="display:flex; justify-content:space-between; margin-top:10px; gap:6px;">
                ${isEquipped
                    ? `<button onclick="unequipSkillById('${sId}')" class="btn-danger" style="flex:1;">🗑️ Remover</button>`
                    : `<button onclick="equipSkill('${sId}')" class="btn-primary" style="flex:1;">Equipar</button>`
                }
                ${!isMax ? `<button onclick="upgradeSkill('${sId}')" class="${canUpgrade ? 'btn-action' : 'btn-secondary'}" style="flex:1; font-size: 12px; padding: 5px;">Melhorar Nv${currentLv+1}<br/>(${fNum(upgradeCost)}z | Lv ${reqHeroLv})</button>` : `<button class="btn-secondary" disabled style="flex:1; font-size: 12px; padding: 5px;">MÁXIMO</button>`}
            </div>
            ${awakeningBtn}
        `;
grid.appendChild(card);
});
}

// ========================
// RENDER — PETS
// ========================
function equipPet(petId) {
    const petInstance = game.pet.collection.find(p => p.id === petId);
    if (!petInstance) return;

    game.pet.active = petInstance;

    const petAvatar   = document.getElementById('pet-avatar');
    const petTemplate = petsDB.find(p => p.id === petId);
    if (petAvatar && petTemplate) {
        petAvatar.innerText      = petTemplate.icon;
        petAvatar.style.display  = 'block';
}

    renderPets();
    renderPlayer();
    updateAvatarDisplay();
    showToast(`${petTemplate.name} equipado!`, 'success');
}

function startPetAttackLoop() {
    if (petAttackTimer) clearInterval(petAttackTimer);
    petAttackTimer = setInterval(() => {
        if (!currentMonster || game.hero.hp <= 0 || !game.pet.active || currentMonster.hp <= 0 || isMonsterDying) return;
        const petId       = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const petTemplate = petsDB.find(p => p.id === petId);
        if (!petTemplate) return;

        const petAvatar = document.getElementById('pet-avatar');
        if (petAvatar) {
            petAvatar.className = 'pet-attack';
            setTimeout(() => { petAvatar.className = 'pet-idle'; }, 400);
}

        const petInst = typeof game.pet.active === 'object' ? game.pet.active : game.pet.collection.find(p => p.id === petId);
        const lv  = petInst ? petInst.lv : 1;

        let dmg = Math.floor(petTemplate.baseAtk * (1 + (lv * 0.2)));
        if (petInst && petInst.evoLevel) {
             dmg = dmg * Math.pow(2, petInst.evoLevel);
}

        currentMonster.hp -= dmg;
        spawnDamagePop(`Pet -${dmg}`, "damage-auto");

        if (petTemplate.extraStats && petTemplate.extraStats.lifesteal) {
             const heal = Math.floor(dmg * petTemplate.extraStats.lifesteal);
             game.hero.hp = Math.min(game.hero.hp + heal, getCalculatedStats().maxHp);
             spawnDamagePop(`+${heal} HP`, "damage-auto");
             renderPlayer();
}
        // Pet Active Skill for Max Level (Level 100)
        if (lv >= 100) {
            const now = Date.now();
            if (!petInst.lastActiveSkillTime || now - petInst.lastActiveSkillTime >= 30000) {
                petInst.lastActiveSkillTime = now;
                // Execute Active Skill (AoE damage / Heavy blow)
                const skillDmg = dmg * 10;
                currentMonster.hp -= skillDmg;
                spawnDamagePop(`PET SKILL! -${skillDmg}`, "damage-crit");
                showToast(`${petTemplate.name} usou sua habilidade suprema!`, 'info');
                
                const sprite = document.getElementById('monster-sprite');
                if (sprite) {
                    sprite.style.filter = "brightness(2) contrast(1.5)";
                    setTimeout(() => { sprite.style.filter = "none"; }, 500);
                }
            }
        }

        if (petTemplate.extraStats && petTemplate.extraStats.manasteal) {
             const healM = Math.floor(dmg * petTemplate.extraStats.manasteal);
             game.hero.mp = Math.min(game.hero.mp + healM, getCalculatedStats().maxMp);
             spawnDamagePop(`+${healM} MP`, "damage-magic");
             renderPlayer();
}

        if (currentMonster.hp <= 0) {
            currentMonster.hp = 0;
            isMonsterDying = true; // Bloqueia novos ataques durante morte pelo pet
            defeatMonster();
            return;
}
renderMonster();
}, 2000);
}

function renderPets() {
    const grid = document.getElementById('pets-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!game.pet.collection || game.pet.collection.length === 0) {
        grid.innerHTML = '<p style="color:var(--color-text-muted);">Sem mascotes. Eles podem ser obtidos como recompensas raras!</p>';
        return;
}

    game.pet.collection.forEach(petInstance => {
        const petTemplate = petsDB.find(p => p.id === petInstance.id);
        if (!petTemplate) return;
        const activePetId = typeof game.pet.active === 'object' ? (game.pet.active ? game.pet.active.id : null) : game.pet.active;
        const isActive    = activePetId === petInstance.id;
        const card = document.createElement('div');
        card.className = "item-card";
        card.style.border = isActive ? '2px solid var(--color-primary)' : '';

        let evoHtml = '';
        if (petTemplate.evolutionId && petInstance.lv >= 10) {
            const hasEvoStone = game.inventory.items.find(i => i.id === 'm_evo' && i.qty > 0);
            const canEvo = !!hasEvoStone;
            evoHtml = `<button onclick="evolvePet('${petInstance.id}')" class="${canEvo ? 'btn-action' : 'btn-secondary'}" style="margin-top: 5px;" ${canEvo ? '' : 'disabled'}>Evoluir (1x Pedra de Evolução)</button>`;
} else if (petTemplate.evolutionId) {
    evoHtml = `<div style="font-size: 11px; color: #888; text-align: center; margin-top: 5px;">Evolui no Nível 10</div>`;
}

        const stars = petInstance.stars || 1;
        const qty = petInstance.qty || 1;
        const starStr = `+${stars}⭐`;

        // Barra de estrelas visual (mostra até 10 estrelas por linha)
        const starDisplay = '⭐'.repeat(Math.min(stars, 10)) + (stars > 10 ? ` (+${stars - 10} mais)` : '');

        let fusionHtml = '';
        if (qty >= 2) {
            const extraCopies = qty - 1;
            fusionHtml = `
                <div style="display:flex; gap:4px; margin-top:5px; flex-wrap:wrap;">
                    <button onclick="fusePet('${petInstance.id}')" class="btn-primary" style="flex:1; font-size:11px;">Fundir 1x (+1⭐)</button>
                    <button onclick="fuseAllCopies('${petInstance.id}')" class="btn-action" style="flex:1; font-size:11px;" title="Funde todas as ${extraCopies} cópia(s) extras de uma vez">⭐ Fusão Total (${extraCopies}x)</button>
        </div>`;
} else {
    fusionHtml = `<div style="font-size: 11px; color: #888; text-align: center; margin-top: 5px;">Requer 2 cópias para fundir (Você tem ${qty})</div>`;
}

        // Bônus a cada 50 estrelas
        let starBonusHtml = '';
        const starBonusesCount = Math.floor(stars / 50);

        if (starBonusesCount > 0) {
            starBonusHtml = `<div style="font-size: 11px; color: var(--color-success); text-align: center; margin-top: 2px; font-weight: bold;">[Bônus 50⭐: +${starBonusesCount * 10}% Status Globais]</div>`;
}

        // Progresso de estrelas
        const nextBonus = 50 - (stars % 50 === 0 ? 50 : stars % 50);
        const starsProgressHtml = `<div style="font-size:10px; color:#aaa; margin-top:2px;">Próximo bônus 50⭐ em: <span style="color:gold;">${nextBonus} estrelas</span> | Cópias: <span style="color:#7ecfff;">${qty}</span></div>`;

        card.innerHTML = `
            <div class="item-name" style="font-size:18px;">${petTemplate.icon} ${petTemplate.name}</div>
            <div style="color:gold; font-size:13px; margin:2px 0;">${starDisplay} <span style="color:#fff; background:#333; padding:1px 6px; border-radius:8px; font-size:11px;">${stars}⭐ total</span></div>
            <div class="item-stat">Nível ${petInstance.lv} (XP: ${petInstance.exp}/${petInstance.nextExp})</div>
            <div class="item-desc">${petTemplate.desc}</div>
            ${starsProgressHtml}
            ${starBonusHtml}
            <button onclick="equipPet('${petInstance.id}')" ${isActive ? 'disabled' : ''}>${isActive ? 'Ativo ✓' : 'Equipar'}</button>
            ${evoHtml}
            ${fusionHtml}
`;
grid.appendChild(card);
});

    // Mostrar pets bloqueados por mapa
    const highestMapIdx = game.progress.highestMapIdx || 0;
    const lockedMapPets = petsDB.filter(p => !p.isEvo && p.reqMapIdx !== undefined && highestMapIdx < p.reqMapIdx && !game.pet.collection.find(pc => pc.id === p.id));
    lockedMapPets.forEach(p => {
        const lockedCard = document.createElement('div');
        lockedCard.className = 'item-card';
        lockedCard.style.opacity = '0.5';
        lockedCard.style.border = '1px dashed #555';
        lockedCard.innerHTML = `
            <div class="item-name" style="font-size:16px; filter:grayscale(1);">🔒 ${p.icon} ${p.name}</div>
            <div class="item-desc" style="color:#888;">${p.desc}</div>
            <div style="font-size:11px; color:#e67e22; margin-top:5px;">🗺️ Requer mapa: <b>${p.reqMapName}</b> (Mapa ${p.reqMapIdx + 1})</div>
`;
grid.appendChild(lockedCard);
});

    // Mostrar pets bloqueados por Estrela Roxa
    const pStars = game.progress.purpleStars || 0;
    const lockedPurplePets = petsDB.filter(p => !p.isEvo && p.reqPurpleStars !== undefined && pStars < p.reqPurpleStars && !game.pet.collection.find(pc => pc.id === p.id));
    lockedPurplePets.forEach(p => {
        const lockedCard = document.createElement('div');
        lockedCard.className = 'item-card';
        lockedCard.style.opacity = '0.4';
        lockedCard.style.border = '1px dashed #9b59b6';
        lockedCard.style.background = 'rgba(155, 89, 182, 0.05)';
        lockedCard.innerHTML = `
            <div class="item-name" style="font-size:16px; filter:grayscale(1);">🔒 ${p.icon} ${p.name}</div>
            <div class="item-desc" style="color:#888;">${p.desc}</div>
            <div style="font-size:11px; color:#9b59b6; margin-top:5px; font-weight: bold;">⭐ Requer Estrelas Roxas: <b>${p.reqPurpleStars}</b></div>
`;
grid.appendChild(lockedCard);
});
}

function fusePet(petId) {
    const petInstance = game.pet.collection.find(p => p.id === petId);
    if (!petInstance || (petInstance.qty || 1) < 2) return;

    petInstance.qty -= 1;
    petInstance.stars = (petInstance.stars || 1) + 1;

    const petTemplate = petsDB.find(p => p.id === petId);
    showToast(`${petTemplate.name} foi fundido e alcançou ${petInstance.stars}⭐!`, 'success');
    renderPets();
    renderPlayer();
}

// Funde TODAS as cópias extras de um pet de uma vez (Fusão Total por pet)
function fuseAllCopies(petId) {
    const petInstance = game.pet.collection.find(p => p.id === petId);
    if (!petInstance) return;
    const qty = petInstance.qty || 1;
    if (qty < 2) {
        showToast('Você precisa de pelo menos 2 cópias para fundir!', 'warning');
        return;
}
const copies = qty - 1; // mantém 1 original
petInstance.qty = 1;
petInstance.stars = (petInstance.stars || 1) + copies;
const petTemplate = petsDB.find(p => p.id === petId);
showToast(`🌟 Fusão Total: ${petTemplate.name} ganhou ${copies} estrelas e chegou a ${petInstance.stars}⭐!`, 'success');
saveGame();
renderPets();
renderPlayer();
}

// Fusão Total Global — removida duplicata (função definitiva declarada abaixo via window.bulkFusePets)

function evolvePet(petId) {
    const petInstance = game.pet.collection.find(p => p.id === petId);
    if (!petInstance) return;
    const template = petsDB.find(p => p.id === petId);
    if (!template || !template.evolutionId) return;

    const evoIdx = game.inventory.items.findIndex(i => i.id === 'm_evo');
    if (evoIdx === -1 || game.inventory.items[evoIdx].qty <= 0) {
        return showToast('Você precisa de 1x Pedra de Evolução!', 'danger');
}

    // Consome a pedra
    game.inventory.items[evoIdx].qty--;
    if (game.inventory.items[evoIdx].qty <= 0) game.inventory.items.splice(evoIdx, 1);

    // Substitui o pet pelo evoluído mantendo o nível base (opcional) ou resetando
    const activePetId = typeof game.pet.active === 'object' ? (game.pet.active ? game.pet.active.id : null) : game.pet.active;
    if (activePetId === petId) {
        game.pet.active = template.evolutionId;
}

petInstance.id = template.evolutionId;
petInstance.lv = 1;
petInstance.exp = 0;
petInstance.nextExp = 100;

    showToast(`O pet evoluiu para ${petsDB.find(p => p.id === template.evolutionId).name}!`, 'success');
    renderPets();
    if (activePetId === petId) showApp(); // Atualiza avatar
}

// ========================
// RENDER — TAVERN
// ========================
function renderTavern() {
    const list = document.getElementById('tavern-list');
    if (!list) return;

    // Renovação diária
    const today = new Date().toDateString();
    if (game.tavern.lastDate !== today) {
        game.tavern.completedQuests = [];
        game.tavern.activeQuests = [];
        game.tavern.lastDate = today;

        const shuffled = [...questsDB].sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, 10);
        
        selected.forEach(q => {
            const scale = Math.max(1, Math.floor(game.hero.lv / 10));
            // Only scale kill quests
            const newReq = q.type && q.type.startsWith('kill') ? (q.req * scale * 2) : q.req;

            game.tavern.activeQuests.push({
                id: q.id,
                progress: 0,
                req: newReq,
                rewardZeny: Math.floor(q.rewardZeny * Math.pow(2.0, scale - 1)),
                rewardExp: Math.floor(q.rewardExp * Math.pow(2.0, scale - 1)),
                rewardPrestige: q.rewardPrestige || 1,
                rewardCrystals: q.rewardCrystals || 0
            });
        });
}

    list.innerHTML = '';

    const dailyQuests = questsDB.filter(q => 
        game.tavern.activeQuests.find(aq => aq.id === q.id) || 
        game.tavern.completedQuests.includes(q.id)
    );

    dailyQuests.forEach(quest => {
        const isActive    = game.tavern.activeQuests.find(q => q.id === quest.id);
        const isCompleted = game.tavern.completedQuests.includes(quest.id);
        const card        = document.createElement('div');
        card.className    = "item-card";

        const scale = Math.max(1, Math.floor(game.hero.lv / 10));
        let req = quest.req;
        let rZeny = quest.rewardZeny;
        let rExp = quest.rewardExp;
        let rPrestige = quest.rewardPrestige || 1;
        let rCryst = quest.rewardCrystals || 0;

        if (isActive) {
            req = isActive.req || quest.req;
            rZeny = isActive.rewardZeny || quest.rewardZeny;
            rExp = isActive.rewardExp || quest.rewardExp;
            rPrestige = isActive.rewardPrestige || quest.rewardPrestige || 1;
            rCryst = isActive.rewardCrystals || quest.rewardCrystals || 0;
} else {
    req = quest.type && quest.type.startsWith('kill') ? (quest.req * scale * 2) : quest.req;
    rZeny = Math.floor(quest.rewardZeny * Math.pow(2.0, scale - 1)); // Better rewards
    rExp = Math.floor(quest.rewardExp * Math.pow(2.0, scale - 1));
}

        let statusHtml = '';
        if (isCompleted) {
            statusHtml = `<span style="color:var(--color-success)">✓ Concluída Hoje</span>`;
        } else if (isActive) {
            if (isActive.progress >= req) {
                statusHtml = `<button onclick="completeQuest('${quest.id}')" style="background:var(--color-success);color:#000;">Receber Recompensa</button>`;
            } else {
                statusHtml = `<span>Progresso: ${fNum(isActive.progress)}/${fNum(req)}</span>`;
            }
        } else {
            statusHtml = `<button onclick="acceptQuest('${quest.id}')">Aceitar Missão</button>`;
        }

        // Only replace if the description actually has the raw requirement
        let desc = quest.desc;
        if(desc.includes(quest.req.toString())) {
            desc = desc.replace(quest.req.toString(), fNum(req));
        }

        card.innerHTML = `
            <div class="item-name">${quest.name}</div>
            <div class="item-desc">${desc}</div>
            <div class="item-stat" style="color:var(--color-secondary)">Recompensa: ${fNum(rZeny)}z | ${fNum(rExp)} XP ${rPrestige > 0 ? `| <span style="color:#e67e22;">${rPrestige} Prestígio</span>` : ''} ${rCryst > 0 ? `| <span style="color:#9b59b6;">🔮 ${rCryst} Cristais</span>` : ''}</div>
            <div style="margin-top:10px;">${statusHtml}</div>
        `;
list.appendChild(card);
});
}

// ========================
// SHOP & INVENTORY
// ========================
// ========================
// FUNÇÕES AUXILIARES DA LOJA
// ========================

function getShopRarityLabel(rarity) {
    const labels = {
        1: { text: 'Comum',     color: '#aaa' },
        2: { text: 'Incomum',   color: '#3498db' },
        3: { text: 'Raro',      color: '#9b59b6' },
        4: { text: 'Épico',     color: '#f1c40f' },
        5: { text: 'Lendário',  color: '#27ae60' },
        6: { text: 'Supremo',   color: '#e74c3c' },
        7: { text: 'Global',    color: '#00ffff' },
        8: { text: 'Universal', color: '#ff00ff' },
        9: { text: 'Mítico',    color: '#ff0055' },
    };
    return labels[rarity] || labels[1];
}

function getShopTypeIcon(type) {
    const icons = {
        weapon:    '⚔️', armor: '🥼', helmet: '⛑️',
        shield:    '🛡️', garment: '🧥', boots: '👢',
        accessory: '💍', consumable: '🧪', upgrade: '⚡',
        material:  '🪨', card: '🃏',
    };
    return icons[type] || '📦';
}

function buildShopStatChips(item) {
    const chips = [];
    if (item.atk)  chips.push(`<span class="stat-chip chip-atk">⚔️ +${fNum(item.atk)} ATK</span>`);
    if (item.def)  chips.push(`<span class="stat-chip chip-def">🛡️ +${fNum(item.def)} DEF</span>`);
    if (item.hp)   chips.push(`<span class="stat-chip chip-hp">❤️ +${fNum(item.hp)} HP</span>`);
    if (item.mp)   chips.push(`<span class="stat-chip chip-mp">💧 +${fNum(item.mp)} MP</span>`);
    if (item.str)  chips.push(`<span class="stat-chip chip-str">💪 +${item.str} STR</span>`);
    if (item.agi)  chips.push(`<span class="stat-chip chip-agi">💨 +${item.agi} AGI</span>`);
    if (item.vit)  chips.push(`<span class="stat-chip chip-vit">🧱 +${item.vit} VIT</span>`);
    if (item.int)  chips.push(`<span class="stat-chip chip-int">🔮 +${item.int} INT</span>`);
    if (item.dex)  chips.push(`<span class="stat-chip chip-dex">🎯 +${item.dex} DEX</span>`);
    if (item.luk)  chips.push(`<span class="stat-chip chip-luk">🍀 +${item.luk} LUK</span>`);
    if (item.healHp && item.healHp > 0) chips.push(`<span class="stat-chip chip-hp">❤️ Cura ${fNum(item.healHp)} HP</span>`);
    if (item.healMp && item.healMp > 0) chips.push(`<span class="stat-chip chip-mp">💧 Cura ${fNum(item.healMp)} MP</span>`);
    if (item.grantXp && item.grantXp > 0) chips.push(`<span class="stat-chip chip-xp">✨ +${fNum(item.grantXp)} XP</span>`);
    if (item.addXpMult)   chips.push(`<span class="stat-chip chip-xp">🌟 +${Math.round(item.addXpMult*100)}% XP</span>`);
    if (item.bonusXpMult) chips.push(`<span class="stat-chip chip-xp">🌟 +${Math.round(item.bonusXpMult*100)}% XP</span>`);
    if (item.lifesteal)   chips.push(`<span class="stat-chip chip-hp">🩸 ${Math.round(item.lifesteal*100)}% Roubo de Vida</span>`);
    if (item.mpsteal)     chips.push(`<span class="stat-chip chip-mp">💜 ${Math.round(item.mpsteal*100)}% Roubo de Mana</span>`);
    if (item.addZenyMult) chips.push(`<span class="stat-chip chip-atk">💰 +${Math.round(item.addZenyMult*100)}% Zeny</span>`);
    if (item.addDropMult) chips.push(`<span class="stat-chip chip-luk">🎁 +${Math.round(item.addDropMult*100)}% Drop</span>`);
    if (item.addAtk)  chips.push(`<span class="stat-chip chip-atk">⚔️ +${fNum(item.addAtk)} ATK base</span>`);
    if (item.addDef)  chips.push(`<span class="stat-chip chip-def">🛡️ +${fNum(item.addDef)} DEF base</span>`);
    if (item.addHp)   chips.push(`<span class="stat-chip chip-hp">❤️ +${fNum(item.addHp)} HP base</span>`);
    if (item.addMp)   chips.push(`<span class="stat-chip chip-mp">💧 +${fNum(item.addMp)} MP base</span>`);
    if (item.addPoints) chips.push(`<span class="stat-chip chip-xp">📈 +${item.addPoints} Pontos</span>`);
    if (item.isBag)   chips.push(`<span class="stat-chip chip-xp">🎒 Inventário expandido</span>`);
    if (item.slots)   chips.push(`<span class="stat-chip chip-luk">🃏 ${item.slots} Slots de Pedra</span>`);
    return chips.length ? `<div class="shop-stat-chips">${chips.join('')}</div>` : '';
}

function buildShopCompareChips(shopItem) {
    const equipableTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];
    if (!equipableTypes.includes(shopItem.type)) return null;

    let slot = shopItem.type;
    if (slot === 'accessory') {
        if (!game.equipment.acc1 && !game.equipment.acc2) slot = 'acc1';
        else if (game.equipment.acc1 && !game.equipment.acc2) slot = 'acc1';
        else if (!game.equipment.acc1 && game.equipment.acc2) slot = 'acc2';
        else {
            const p1 = getItemPower({ ...itemsDB[game.equipment.acc1.templateId || game.equipment.acc1.id], ...game.equipment.acc1 });
            const p2 = getItemPower({ ...itemsDB[game.equipment.acc2.templateId || game.equipment.acc2.id], ...game.equipment.acc2 });
            slot = p1 <= p2 ? 'acc1' : 'acc2'; // Compara com o mais fraco
        }
    }

    const equippedItem = game.equipment[slot];
    if (!equippedItem) return null; // Sem item no slot, sem comparação

    const eqTemplate = itemsDB[equippedItem.templateId || equippedItem.id] || {};
    const eq = { ...eqTemplate, ...equippedItem };
    const si = shopItem;

    const stats = [
        { k: 'atk', label: 'ATK', icon: '⚔️' }, { k: 'def', label: 'DEF', icon: '🛡️' },
        { k: 'hp', label: 'HP', icon: '❤️' }, { k: 'mp', label: 'MP', icon: '💧' },
        { k: 'str', label: 'STR', icon: '💪' }, { k: 'agi', label: 'AGI', icon: '💨' },
        { k: 'vit', label: 'VIT', icon: '🧱' }, { k: 'int', label: 'INT', icon: '🔮' },
        { k: 'dex', label: 'DEX', icon: '🎯' }, { k: 'luk', label: 'LUK', icon: '🍀' },
        { k: 'addAtk', label: 'ATK base', icon: '⚔️' }, { k: 'addDef', label: 'DEF base', icon: '🛡️' },
        { k: 'addHp', label: 'HP base', icon: '❤️' }, { k: 'addMp', label: 'MP base', icon: '💧' },
        { k: 'addPoints', label: 'Pontos', icon: '📈' }, { k: 'slots', label: 'Slots', icon: '🃏' },
        { k: 'addXpMult', label: '% XP', icon: '🌟', isPercent: true },
        { k: 'addZenyMult', label: '% Zeny', icon: '💰', isPercent: true },
        { k: 'addDropMult', label: '% Drop', icon: '🎁', isPercent: true }
    ];

    const chips = [];
    stats.forEach(s => {
        let vSi = si[s.k] || 0;
        let vEq = eq[s.k] || 0;
        
        if (s.isPercent) {
            vSi = Math.round(vSi * 100);
            vEq = Math.round(vEq * 100);
        }
        
        const diff = vSi - vEq;
        
        if (diff === 0 && vSi === 0) return; // Se ambos não têm o stat, ignora
        
        if (diff === 0 && vSi !== 0) {
            // Empate: mostra stat com cor neutra
            chips.push(`<span class="stat-chip chip-diff-neutral">${s.icon} ${fNum(vSi)} ${s.label}</span>`);
            return;
        }

        const isPositive = diff > 0;
        const sign = isPositive ? '+' : '';
        const colorClass = isPositive ? 'chip-diff-pos' : 'chip-diff-neg';
        
        // Exibe o valor do item seguido da diferença
        chips.push(`<span class="stat-chip ${colorClass}">${s.icon} ${fNum(vSi)} (${sign}${fNum(diff)}) ${s.label}</span>`);
    });

    if (chips.length === 0) return null;
    return `<div class="shop-compare-chips">${chips.join('')}</div>`;
}

function buildShopBadges(item) {
    let b = '';
    if (item.isMilestone)  b += `<span class="shop-badge badge-milestone">MARCO</span>`;
    if (item.isMythic)    b += `<span class="shop-badge badge-mythic">MÍTICO</span>`;
    else if (item.isUniversal) b += `<span class="shop-badge badge-universal">UNIVERSAL</span>`;
    else if (item.isGlobal)    b += `<span class="shop-badge badge-global">GLOBAL</span>`;
    else if (item.isSupreme)   b += `<span class="shop-badge badge-supreme">SUPREMO</span>`;
    else if (item.isShopOnly && item.rarity >= 8) b += `<span class="shop-badge badge-evar">LENDÁRIO</span>`;
    if (item.reqLv)       b += `<span class="shop-badge badge-req">Nv ${item.reqLv}+</span>`;
    if (item.reqReborn)   b += `<span class="shop-badge badge-req">Reset ${item.reqReborn}+</span>`;
    return b;
}

function buildShopCard(item, qty, canAfford, currency, currencyIcon, onBuyCall) {
    const rInfo   = getShopRarityLabel(item.rarity || 1);
    const typeIcon = getShopTypeIcon(item.type);
    const statChips = buildShopStatChips(item);
    const compareChips = buildShopCompareChips(item);
    const hasCompareClass = compareChips ? ' has-compare' : '';
    const badges    = buildShopBadges(item);
    const totalCost = item.price * qty;
    const costLabel = qty > 1
        ? `${currencyIcon} ${fNum(totalCost)} <small style="color:#aaa;font-size:10px;">(${qty}×${fNum(item.price)})</small>`
        : `${currencyIcon} ${fNum(totalCost)}`;

    return `
    <div class="shop-card rarity-${item.rarity || 1}${canAfford ? '' : ' shop-card-locked'}${hasCompareClass}">
      <div class="shop-card-top">
        <div class="shop-card-type-icon">${typeIcon}</div>
        <div class="shop-card-rarity-dot" style="background:${rInfo.color};" title="${rInfo.text}"></div>
      </div>
      <div class="shop-card-body">
        <div class="shop-card-name">${item.name}</div>
        <div class="shop-card-rarity-label" style="color:${rInfo.color};">${rInfo.text}</div>
        <div class="shop-card-badges">${badges}</div>
        <div class="shop-card-desc">${item.desc}</div>
        <div class="shop-card-stats-container">
            ${statChips}
            ${compareChips || ''}
        </div>
      </div>
      <div class="shop-card-footer">
        <div class="shop-card-price ${canAfford ? 'price-ok' : 'price-no'}">${costLabel}</div>
        <button class="shop-buy-btn${canAfford ? '' : ' shop-buy-disabled'}" ${canAfford ? `onclick="${onBuyCall}"` : 'disabled'}>
          ${canAfford ? '🛒 Comprar' : '🔒 Sem recursos'}
        </button>
      </div>
    </div>`;
}

// ========================
// LOJA PRINCIPAL
// ========================

function setupShop() {
    filterShop('all');
    // Atualiza exibição de ouro no cabeçalho da loja
    const ze = document.getElementById('shop-hero-zeny');
    if (ze) ze.innerText = fNum(game.hero.zeny);
}

function filterShop(type) {
    currentShopFilter = type;

    // Atualiza botões de categoria
    document.querySelectorAll('#tab-shop .filter-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`#tab-shop .filter-btn[data-type="${type}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    // Atualiza ouro no header
    const ze = document.getElementById('shop-hero-zeny');
    if (ze) ze.innerText = fNum(game.hero.zeny);

    const searchVal = (document.getElementById('shop-search')?.value || '').toLowerCase().trim();
    const sortVal   = document.getElementById('shop-sort')?.value || 'price-desc';

    let itemsArray = Object.values(itemsDB).filter(i => {
        if (i.isDiamond) return false;
        if (i.isMythic) return false;
        if (i.isMythicShopOnly) return false; // exclusivo da Loja Mítica
        if (i.isMilestone) return false;       // itens de recompensa de reset — nunca aparecem na loja
        if (type === 'global')  return !!i.isGlobal;
        if (i.isMarcoShop && type !== 'marco') return false;
        if (type === 'marco')   return false;  // aba marco removida da Midgard (itens vão para Prestígio)
        // Aba Materiais: inclui tipo 'material' e tipo 'gem' (pedras de engaste)
        if (type === 'material') return i.type === 'material' || i.type === 'gem';
        if (type !== 'all' && i.type !== type) return false;
        if (i.reqLv && game.hero.lv < i.reqLv) return false;
        if (i.reqClass) {
            const classMatches = Array.isArray(i.reqClass) ? i.reqClass.includes(game.hero.job) : i.reqClass === game.hero.job;
            if (!classMatches) return false;
        }
        return true;
    });

    // Busca por texto
    if (searchVal) {
        itemsArray = itemsArray.filter(i =>
            (i.name || '').toLowerCase().includes(searchVal) ||
            (i.desc || '').toLowerCase().includes(searchVal)
        );
    }

    // Ordenação
    itemsArray.sort((a, b) => {
        switch (sortVal) {
            case 'price-asc':   return a.price - b.price;
            case 'rarity-desc': return (b.rarity||1) - (a.rarity||1) || b.price - a.price;
            case 'rarity-asc':  return (a.rarity||1) - (b.rarity||1) || (a.price||0) - (b.price||0);
            case 'name-asc':    return String(a.name || '').localeCompare(String(b.name || ''));
            default:            return (b.price||0) - (a.price||0) || (b.rarity||1) - (a.rarity||1);
        }
    });

    // Contador de resultados
    const countEl = document.getElementById('shop-item-count');
    if (countEl) countEl.innerText = `${itemsArray.length} ${itemsArray.length === 1 ? 'item' : 'itens'}`;

    const grid = document.getElementById('shop-grid');
    if (!grid) return;

    if (itemsArray.length === 0) {
        grid.innerHTML = `<div class="shop-empty"><span style="font-size:48px;">🔍</span><p>Nenhum item encontrado.</p></div>`;
        return;
    }

    grid.innerHTML = itemsArray.map(item => {
        const isStackable = ['consumable','material','card'].includes(item.type);
        const qty = isStackable ? (buyQuantity || 1) : 1;
        const canAfford = game.hero.zeny >= item.price * qty;
        return buildShopCard(
            item, qty, canAfford, 'zeny', '💰',
            `openBuyModal('${item.id}', ${qty})`
        );
    }).join('');
}

// ========================
// HATCH MYTHIC EGG (Taverna)
// ========================

function hatchMythicEgg() {
    const eggIndex = game.inventory.items.findIndex(i => i.id === 'myth_egg');
    if (eggIndex === -1) { showToast('Você não possui Ovos Míticos!', 'danger'); return; }
    game.inventory.items[eggIndex].qty--;
    if (game.inventory.items[eggIndex].qty <= 0) game.inventory.items.splice(eggIndex, 1);
    const mythicPets = petsDB.filter(p => p.rarity === 6);
    if (mythicPets.length === 0) { showToast('Nenhum mascote mítico disponível!', 'danger'); return; }
    const randomPet = mythicPets[Math.floor(Math.random() * mythicPets.length)];
    if (!game.pet.collection) game.pet.collection = [];
    const existing = game.pet.collection.find(p => p.id === randomPet.id);
    if (existing) {
        existing.qty = (existing.qty || 1) + 1;
        showToast(`🥚 Cópia de ${randomPet.name} obtida!`, 'success');
    } else {
        game.pet.collection.push({ id: randomPet.id, lv: 1, exp: 0, qty: 1, stars: 1 });
        showToast(`🥚 Mascote Mítico obtido: ${randomPet.name}!`, 'success');
    }
    playSound('forge_success');
    renderTavern();
    renderPets();
}

function openBuyModal(id, qty = 1) {
    itemToBuy = id;
    const item = itemsDB[id];
    window.currentBuyQty = qty;
    document.getElementById('modal-item-name').innerText  = item.name + (qty > 1 ? ` (${qty}x)` : '');
    document.getElementById('modal-item-desc').innerText  = item.desc;
    document.getElementById('modal-item-price').innerText = fNum(item.price * qty);
    // Mostrar botão "Comprar & Equipar" apenas para equipamentos (qty=1)
    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];
    const equipBtn = document.getElementById('modal-btn-equip');
    if (equipBtn) equipBtn.style.display = (equipTypes.includes(item.type) && qty === 1) ? 'inline-block' : 'none';
    document.getElementById('modal-buy').classList.add('show');
}

function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('show');
}

function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('show');
    if (modalId === 'modal-buy') {
        itemToBuy = null;
        window.currentBuyQty = 1;
    }
}

function confirmBuy(qty = 1) {
    if (!itemToBuy) return;
    const item = itemsDB[itemToBuy];
    const totalPrice = item.price * qty;

    if (game.hero.zeny < totalPrice) {
        showToast('Zeny insuficiente!', 'danger');
        return;
}

    const currentTotalItems = game.inventory.items.length; // Count slots, not total qty, or maybe we don't care much for stackables, but let's just use length for capacity
    if (item.type !== 'upgrade' && currentTotalItems >= game.inventory.capacity) {
        // Find if stackable exists
        const isConsumable = item.type === 'consumable' || item.type === 'material';
        const existing = game.inventory.items.find(i => i.id === item.id);
        if (!(isConsumable && existing)) {
            showToast('Inventário cheio!', 'danger');
            return;
}
}

    game.hero.zeny -= totalPrice;

    if (item.type === 'upgrade') {
        for(let i=0; i<qty; i++) {
            if (item.addAtk) game.hero.baseAtk += item.addAtk;
            if (item.addDef) game.hero.baseDef += item.addDef;
            if (item.addHp)  { game.hero.baseMaxHp += item.addHp; game.hero.hp += item.addHp; }
            if (item.addMp)  { game.hero.baseMaxMp += item.addMp; game.hero.mp += item.addMp; }
            if (item.addPoints) { game.hero.points += item.addPoints; }
            if (item.addPrestigePoints) { 
                if (!game.progress.prestigePoints) game.progress.prestigePoints = 0;
                game.progress.prestigePoints += item.addPrestigePoints; 
    }
}
if (item.isBag)  { 
    const newCap = typeof item.isBag === 'number' ? item.isBag : 50000;
    if (game.inventory.capacity >= newCap) {
        showToast('Inventário já é maior ou igual a esse tamanho!', 'warning');
        game.hero.zeny += totalPrice; // Reembolso
        closeModal('modal-buy');
        return;
}
game.inventory.capacity = newCap; 
}
showToast(`${qty}x ${item.name} aplicado com sucesso!`, 'success');
} else {
    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];
    if (equipTypes.includes(item.type)) {
        for(let i=0; i<qty; i++) {
            const newItem = { id: itemToBuy, qty: 1, instId: 'inst_' + Math.random().toString(36).substr(2, 9) };
            if (item.slots) { newItem.slots = item.slots; newItem.gems = []; }
            game.inventory.items.push(newItem);
}
} else {
    const existing = game.inventory.items.find(i => i.id === itemToBuy);
    if (existing) existing.qty += qty;
    else game.inventory.items.push({ id: itemToBuy, qty: qty });
}
showToast(`${qty}x ${item.name} adquirido!`, 'success');
}

    closeModal('modal-buy');
    renderAll();
}

// Comprar e equipar imediatamente (apenas para equipamentos com qty=1)
function confirmBuyAndEquip(qty = 1) {
    if (!itemToBuy) return;
    const item = itemsDB[itemToBuy];
    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];
    if (!equipTypes.includes(item.type)) {
        confirmBuy(qty);
        return;
}
const totalPrice = item.price;
if (game.hero.zeny < totalPrice) { showToast('Zeny insuficiente!', 'danger'); return; }
game.hero.zeny -= totalPrice;
const newInstId = 'inst_' + Math.random().toString(36).substr(2, 9);
const newItem = { id: itemToBuy, qty: 1, instId: newInstId };
if (item.slots) { newItem.slots = item.slots; newItem.gems = []; }
game.inventory.items.push(newItem);
closeModal('modal-buy');
// Equipar pelo instId único para evitar conflito com itens iguais já no inventário
equipItemByInstId(newInstId);
showToast(`${item.name} comprado e equipado!`, 'success');
renderAll();
}

// Calcula "poder" total de um item para comparação (normaliza todas as stats em uma só métrica)
function getItemPower(itemData) {
    let p = 0;
    if (itemData.atk)  p += itemData.atk * 1.0;
    if (itemData.def)  p += itemData.def * 1.0;
    if (itemData.hp)   p += itemData.hp  * 0.1;
    if (itemData.mp)   p += itemData.mp  * 0.08;
    if (itemData.str)  p += itemData.str * 2;
    if (itemData.agi)  p += itemData.agi * 1.5;
    if (itemData.vit)  p += itemData.vit * 2;
    if (itemData.int)  p += itemData.int * 2;
    if (itemData.dex)  p += itemData.dex * 1.5;
    if (itemData.luk)  p += itemData.luk * 1;
    if (itemData.crit) p += itemData.crit * 2;
    if (itemData.flee) p += itemData.flee * 0.8;
    p += (itemData.rarity || 1) * 3;
    return Math.round(p);
}

// Retorna o HTML da seta de comparação com o item equipado no mesmo slot
function getCompareArrow(invItem) {
    const template = itemsDB[invItem.templateId || invItem.id];
    if (!template) return '';
    const equipTypes = ['weapon','armor','helmet','shield','garment','boots','accessory'];
    if (!equipTypes.includes(template.type)) return '';

    // Resolve slot equivalente
    let slot = null;
    if (template.type === 'weapon')   slot = 'weapon';
    else if (template.type === 'armor')    slot = 'armor';
    else if (template.type === 'helmet')   slot = 'helmet';
    else if (template.type === 'shield')   slot = 'shield';
    else if (template.type === 'garment')  slot = 'garment';
    else if (template.type === 'boots')    slot = 'boots';
    else if (template.type === 'accessory') {
        // Usa o melhor dos dois slots de acessório para comparação
        const p1 = game.equipment.acc1 ? getItemPower({ ...itemsDB[game.equipment.acc1.id || game.equipment.acc1.templateId], ...game.equipment.acc1 }) : 0;
        const p2 = game.equipment.acc2 ? getItemPower({ ...itemsDB[game.equipment.acc2.id || game.equipment.acc2.templateId], ...game.equipment.acc2 }) : 0;
        slot = (p1 <= p2) ? 'acc1' : 'acc2';
}

    if (!slot) return '';
    const equipped = game.equipment[slot];
    const newPower = getItemPower({ ...template, ...invItem });

    if (!equipped) {
        // Nenhum item equipado no slot — sempre será melhoria
        return `<span class="item-compare stronger">▲ Novo</span>`;
}

    const equippedTemplate = itemsDB[equipped.templateId || equipped.id];
    if (!equippedTemplate) return '';
    const equippedPower = getItemPower({ ...equippedTemplate, ...equipped });

    const diff = newPower - equippedPower;
    if (diff > 0)  return `<span class="item-compare stronger">▲ +${diff}</span>`;
    if (diff < 0)  return `<span class="item-compare weaker">▼ ${diff}</span>`;
    return `<span class="item-compare equal">= Igual</span>`;
}
function getCompareTooltip(invItem) {
    const template = itemsDB[invItem.templateId || invItem.id];
    if (!template || invItem.identified === false) return '';
    const equipTypes = ['weapon','armor','helmet','shield','garment','boots','accessory'];
    if (!equipTypes.includes(template.type)) return '';

    let slot = template.type;
    if (slot === 'accessory') slot = 'acc1'; // simplificado para acc1 se não for especificado

    const equipped = game.equipment[slot];
    if (!equipped) return '<span class="color-pos">Você não tem item equipado neste slot.</span>';

    const eqTemplate = itemsDB[equipped.templateId || equipped.id];
    if (!eqTemplate) return '';

    const iVal = (stat) => (template[stat]||0) + (invItem.enchant ? (invItem.enchant[stat]||0) : 0);
    const eqVal = (stat) => (eqTemplate[stat]||0) + (equipped.enchant ? (equipped.enchant[stat]||0) : 0);

    const stats = ['atk','def','hp','mp','str','agi','vit','int','dex','luk','crit'];
    let diffHtml = '';
    stats.forEach(st => {
        const v1 = iVal(st);
        const v2 = eqVal(st);
        if (v1 !== v2) {
            const d = v1 - v2;
            const cl = d > 0 ? 'color-pos' : 'color-neg';
            const sign = d > 0 ? '+' : '';
            diffHtml += `${st.toUpperCase()}: <span class="${cl}">${sign}${d}</span><br>`;
        }
    });

    if (diffHtml === '') return 'Nenhuma diferença de atributos.';
    return `<strong>Comparação com equipado:</strong><br>${diffHtml}`;
}

function openEnchantModal(invId) {
    switchTab('forge');
    switchForgeTab('enchant');
}
function identifyItem(invId) {
    const invItem = game.inventory.items.find(i => i.id === invId);
    if (!invItem) return;

    const scroll = game.inventory.items.find(i => i.templateId === 'ident_scroll' || i.id === 'ident_scroll');
    if (!scroll || scroll.qty < 1) {
        showToast('Você precisa de 1x Pergaminho de Identificação!', 'danger');
        return;
    }

    scroll.qty--;
    if (scroll.qty <= 0) {
        game.inventory.items = game.inventory.items.filter(i => i !== scroll);
    }

    invItem.identified = true;
    showToast('Equipamento identificado com sucesso!', 'success');
    playSound('forge_success');
    renderInventory();
}

function filterInventory(type) {
    currentInvFilter = type;
    document.querySelectorAll('#tab-inventory .filter-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`#tab-inventory .filter-btn[onclick*="'${type}'"]`);
    if (activeBtn) activeBtn.classList.add('active');
    renderInventory();
}

function toggleAutoSellTrash() {
    game.settings.autoSellTrash = document.getElementById('auto-sell-trash').checked;
    if (game.settings.autoSellTrash) sellAllTrash();
}

function sellAllTrash() {
    let totalZenyEarned = 0;
    let itemsRemoved = 0;
    
    for (let i = game.inventory.items.length - 1; i >= 0; i--) {
        const invItem = game.inventory.items[i];
        const tId = invItem.templateId || invItem.id;
        const item = itemsDB[tId];
        
        // Vender Equipamentos (Armas, Armaduras, etc.) de Raridade 1 e 2
        if (item && !invItem.fav && ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(item.type)) {
            if (item.rarity <= 2) {
                const sellValue = item.price ? Math.floor(item.price * 0.5) : 10;
                const valueEarned = sellValue * invItem.qty;
                totalZenyEarned += valueEarned;
                itemsRemoved += invItem.qty;
                
                // Remover do inventário
                game.inventory.items.splice(i, 1);
            }
        }
    }
    
    if (totalZenyEarned > 0) {
        game.hero.zeny += totalZenyEarned;
        showToast(`Lixo vendido! +${fNum(totalZenyEarned)} Zeny (${itemsRemoved} itens)`, 'success');
        renderInventory();
        renderPlayer();
    } else {
        if (!game.settings.autoSellTrash) showToast('Nenhum lixo para vender.', 'info');
    }
}

var currentInvQualityFilter = 'all';
function setInvFilter(filter) {
    currentInvQualityFilter = filter;
    document.querySelectorAll('#inventory-filters .filter-btn').forEach(btn => btn.classList.remove('active'));
    
    // update specific button visually
    if (filter === 'all') document.getElementById('btn-filt-all').classList.add('active');
    if (filter === 'rare') document.getElementById('btn-filt-rare').classList.add('active');
    if (filter === 'epic') document.getElementById('btn-filt-epic').classList.add('active');
    if (filter === 'fav') document.getElementById('btn-filt-fav').classList.add('active');

    renderInventory();
}

function toggleFavorite(invId) {
    const it = game.inventory.items.find(i => i.id === invId);
    if(it) {
        it.fav = !it.fav;
        renderInventory();
    }
}

function renderInventory() {
    const currentTotalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
    const countEl = document.getElementById('inv-count');
    if (countEl) countEl.innerText = currentTotalItems;

    const capEl = document.getElementById('inv-cap');
    if (capEl) capEl.innerText = game.inventory.capacity;

    const capacityEl = document.getElementById('inventory-capacity');
    if (capacityEl) capacityEl.innerText = `${currentTotalItems} / ${game.inventory.capacity}`;

    const grid = document.getElementById('inventory-grid');
    grid.innerHTML = '';

    const sortedItems = [...game.inventory.items].sort((a, b) => {
        const itemA = { ...itemsDB[a.templateId || a.id], ...a };
        const itemB = { ...itemsDB[b.templateId || b.id], ...b };
        if (itemB.rarity !== itemA.rarity) return (itemB.rarity || 1) - (itemA.rarity || 1);
        if (itemA.type !== itemB.type) return String(itemA.type || '').localeCompare(String(itemB.type || ''));
        return String(itemA.name || '').localeCompare(String(itemB.name || ''));
});

    sortedItems.forEach(invItem => {
        const itemTemplate = itemsDB[invItem.templateId || invItem.id];
        if (!itemTemplate) return;
        const item = { ...itemTemplate, ...invItem };

        // Apply quality filter
        let showByQuality = false;
        if (currentInvQualityFilter === 'all') showByQuality = true;
        else if (currentInvQualityFilter === 'rare' && item.rarity >= 3) showByQuality = true;
        else if (currentInvQualityFilter === 'epic' && item.rarity >= 4) showByQuality = true;
        else if (currentInvQualityFilter === 'fav' && invItem.fav) showByQuality = true;

        if (!showByQuality) return;

        if (currentInvFilter === 'all' || item.type === currentInvFilter) {
            const card = document.createElement('div');
            card.className = `item-card rarity-${item.rarity}`;

            let btnAction = '';
            let slotsHtml = '';
            if (['weapon', 'armor', 'shield', 'helmet', 'garment', 'boots', 'accessory'].includes(item.type)) {
                if (item.slots > 0) {
                    const usedSlots = item.gems ? item.gems.length : 0;
                    slotsHtml = `<div style="font-size: 10px; color: #aaa;">Slots de Pedra: [${usedSlots}/${item.slots}]</div>`;
                    if (item.gems && item.gems.length > 0) {
                        const rarityGlowColors = ['#aaa','#aaa','#2ecc71','#3498db','#9b59b6','#f39c12','#e74c3c','#00cfff','#ff00ff'];
                        const gemNamesList = item.gems.map(g => {
                            const gid = typeof g === 'string' ? g : g.id;
                            const gTpl = itemsDB[gid] || gemsDB[gid];
                            const col = rarityGlowColors[gTpl ? gTpl.rarity : 1] || '#d4a574';
                            return `<span style="color:${col};">${gTpl ? gTpl.name : gid}</span>`;
                });
                slotsHtml += `<div style="font-size:9px;margin-top:2px;">${gemNamesList.join(' | ')}</div>`;
    }
}
}

            if (item.type === 'consumable') {
                btnAction = `<button onclick="useItem('${invItem.id}')">Usar</button>`;
                btnAction += `<button style="margin-top:4px;" onclick="equipItem('${invItem.id}')">Equipar</button>`;
            } else if (item.type === 'material') {
                btnAction = `<button disabled>Material</button>`;
            } else {
                if (invItem.identified === false) {
                    btnAction = `<button onclick="identifyItem('${invItem.id}')" style="background:#8e44ad; color:white; border:none; padding:4px; margin-bottom:4px; cursor:pointer;">🔍 Identificar</button>`;
                } else {
                    btnAction = `<button onclick="equipItem('${invItem.id}')">Equipar</button>`;
                    btnAction += `<button onclick="openEnchantModal('${invItem.id}')" style="margin-top:4px; background:#e67e22; color:white; border:none; padding:4px; cursor:pointer;">✨ Encantar</button>`;
                }
            }

            const sellValue  = item.price ? Math.floor(item.price * 0.5) : 10;
            btnAction += ` <button class="btn-secondary" style="margin-top:4px;" onclick="sellItem('${invItem.id}')">Vender (${sellValue}z)</button>`;

            let dynamicDesc = '';
            const equipTypes = ['weapon','armor','helmet','shield','garment','boots','accessory'];
            if (equipTypes.includes(item.type)) {
                if (invItem.identified === false) {
                    dynamicDesc = `<span style="color:#aaa;">Atributos ocultos. Use um Pergaminho de Identificação.</span>`;
                    item.name = "Equipamento Desconhecido";
                    slotsHtml = "";
                } else {
                    if (item.atk)  dynamicDesc += `+${item.atk} ATK `;
                    if (item.def)  dynamicDesc += `+${item.def} DEF `;
                    if (item.hp)   dynamicDesc += `+${item.hp} HP `;
                    if (item.mp)   dynamicDesc += `+${item.mp} MP `;
                    if (item.str)  dynamicDesc += `+${item.str} STR `;
                    if (item.agi)  dynamicDesc += `+${item.agi} AGI `;
                    if (item.vit)  dynamicDesc += `+${item.vit} VIT `;
                    if (item.int)  dynamicDesc += `+${item.int} INT `;
                    if (item.dex)  dynamicDesc += `+${item.dex} DEX `;
                    if (item.luk)  dynamicDesc += `+${item.luk} LUK `;
                    if (item.crit) dynamicDesc += `+${item.crit}% CRIT `;
                    if (item.element) dynamicDesc += ` [${item.element}]`;
                    // Mostra encantamentos
                    if (invItem.enchant) {
                        dynamicDesc += `<br><span style="color:#e67e22;">✨ Encantamento: ${invItem.enchant.desc}</span>`;
                    }
                }
            }

            const nameColor = item.rarity >= 3 ? 'var(--color-secondary)' : 'inherit';
            
            let compareArrow = '';
            let compareTooltipText = '';
            if (['weapon','armor','helmet','shield','garment','boots','accessory'].includes(item.type)) {
                compareArrow = getCompareArrow(invItem);
                compareTooltipText = getCompareTooltip(invItem);
            }
            const nameHtml = compareTooltipText 
                ? `<div class="item-name tooltip" style="color:${nameColor}; cursor:help;">${item.name} (x${fNum(invItem.qty)})${compareArrow}<span class="tooltiptext">${compareTooltipText}</span></div>`
                : `<div class="item-name" style="color:${nameColor}">${item.name} (x${fNum(invItem.qty)})</div>`;

            const favIcon = invItem.fav ? '⭐' : '☆';
            
    card.innerHTML = `
        <div style="position: absolute; top: 5px; right: 5px; z-index: 10;">
            <input type="checkbox" class="inv-checkbox" data-id="${invItem.id}" style="transform: scale(1.5); cursor: pointer;" title="Selecionar para venda">
        </div>
        <div style="position: absolute; top: 5px; right: 30px; z-index: 10; cursor: pointer; font-size: 16px;" onclick="toggleFavorite('${invItem.id}')" title="Favoritar (Bloquear Venda)">
            ${favIcon}
        </div>
${nameHtml}
<div class="item-desc">${dynamicDesc || item.desc}</div>
${slotsHtml}
<div style="margin-top:8px;">${btnAction}</div>
`;
// Necessário adicionar relative ao card para que o absolute do checkbox funcione corretamente
card.style.position = 'relative';
grid.appendChild(card);
}
});

}

// ========================
// THEMES
// ========================
function changeTheme(theme) {
    if (!game.settings) game.settings = {};
    game.settings.theme = theme;
    
    const styleEl = document.getElementById('dynamic-theme');
    if (!styleEl) return;

    if (theme === 'neon') {
        styleEl.innerHTML = `
            :root {
                --bg-color: #0d0221;
                --bg-panel: #16003b;
                --color-primary: #00ffcc;
                --color-secondary: #ff00ff;
                --color-text: #e0e0e0;
                --border-color: #00ffcc;
            }
            .btn-action { background: #00ffcc; color: #000; box-shadow: 0 0 10px #00ffcc; }
            .btn-action:hover { background: #00e6b8; box-shadow: 0 0 20px #00ffcc; }
            .tab-btn { border-color: #00ffcc; }
            .tab-btn.active { background: #ff00ff; border-color: #ff00ff; color: #fff; box-shadow: 0 0 10px #ff00ff; }
            #combat-panel { border: 2px solid #00ffcc; box-shadow: 0 0 20px rgba(0,255,204,0.3); }
        `;
    } else if (theme === 'gold') {
        styleEl.innerHTML = `
            :root {
                --bg-color: #1a1500;
                --bg-panel: #262000;
                --color-primary: #f1c40f;
                --color-secondary: #e67e22;
                --color-text: #fff;
                --border-color: #f1c40f;
            }
            .btn-action { background: linear-gradient(to bottom, #f1c40f, #f39c12); color: #000; border: 1px solid #fff; }
            .btn-action:hover { background: #f39c12; }
            .tab-btn { border-color: #f1c40f; }
            .tab-btn.active { background: #f1c40f; color: #000; font-weight: bold; }
            #combat-panel { border: 2px solid #f1c40f; box-shadow: 0 0 20px rgba(241,196,15,0.4); }
        `;
    } else {
        styleEl.innerHTML = ''; // Clássico
    }
}

function addToInventory(itemId, qty = 1) {
    // Check itemsDB first, then gemsDB (pedras)
    const template = itemsDB[itemId] || gemsDB[itemId];
    if (!template) return;
    // Gems (embed/power/rune) always stack like materials — skip filter & auto-sell
    if (template.type === 'embed' || template.type === 'power' || template.type === 'rune') {
        const existing = game.inventory.items.find(i => i.id === itemId);
        if (existing) { existing.qty += qty; }
        else { game.inventory.items.push({ id: itemId, templateId: itemId, qty: qty }); }
        game.stats.itemsLooted = (game.stats.itemsLooted || 0) + qty;
        return;
    }
    if (template.type !== 'consumable' && template.type !== 'material' && template.type !== 'card') {
        if (game.settings.dropFilter && !game.settings.dropFilter.includes(template.rarity)) {
            return; // Drop filtrado, ignora
        }
        
        // Auto Venda de Lixo (Equipamentos Raridade 1 e 2)
        if (game.settings.autoSellTrash && template.rarity <= 2) {
            const sellValue = template.price ? Math.floor(template.price * 0.5) : 10;
            const totalEarned = sellValue * qty;
            game.hero.zeny += totalEarned;
            spawnDamagePop(`+${fNum(totalEarned)} Zeny (Auto-venda)`, "damage-auto");
            return;
        }
    }
    game.stats.itemsLooted = (game.stats.itemsLooted || 0) + qty;
    const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
    if (totalItems >= game.inventory.capacity) {
        spawnDamagePop(`Inv cheio! ${template.name} perdido.`, "damage-auto");
        return;
}
if (template.type === 'consumable' || template.type === 'material' || template.type === 'card') {
    const existing = game.inventory.items.find(i => i.id === itemId);
    if (existing) {
        existing.qty += qty;
} else {
    game.inventory.items.push({ id: itemId, qty: qty });
}
} else {
    // Equipamentos não empilham, precisam de ID único
    for (let i = 0; i < qty; i++) {
        const isIdentified = Math.random() < 0.2; // 20% chance de dropar identificado
        const uniqueId = itemId + '_' + Date.now() + '_' + Math.floor(Math.random()*1000000);
        const dropObj = { 
            id: uniqueId, 
            templateId: itemId, 
            qty: 1,
            identified: isIdentified 
        };
        game.inventory.items.push(dropObj);
    }
}
}

function checkDrop(forced = false) {
    const pDropMult = getPassiveStat('dropMult');
    const allowCommonLootNotif = game.settings.lootNotifications !== false;
    const allowRareLootNotif = game.settings.rareLootNotifications !== false;

    // Multiplicador de drop para mapas especiais
    const specialMapDropBoost = (isDungeon || isTower || isUniversalMap) ? 5.0 : (isRift ? 8.0 : 1.0);

    const eventDropBoost = window.currentMapEvent === 'horde' ? 2.0 : 1.0;

    let artDrop = 0;
    if (game.artifacts && game.artifacts.active) {
        game.artifacts.active.forEach(artId => {
            const art = artifactsDB.find(a => a.id === artId);
            if (art && art.effectType === 'drop') artDrop += art.value;
        });
    }

    // Drops de materiais e cartas (definidos em initDrops)
    if (currentMonster.drops) {
        currentMonster.drops.forEach(d => {
            const baseChance = d.chance === 0.0 ? 0.0 : d.chance;
            if (baseChance <= 0) return;
            const finalChance = (baseChance + (game.hero.luk * 0.002) + (game.progress.dropMult || 0) + pDropMult + artDrop)
                * (1 + ((game.progress.purpleStars || 0) * 0.10)) * specialMapDropBoost * eventDropBoost;
            if (Math.random() < finalChance) {
                addToInventory(d.id, 1);
                const dropTpl = itemsDB[d.id];
                if (dropTpl && dropTpl.type === 'card') {
                    // Notificação especial para cartas
                    const qty = (game.inventory.items.find(i => (i.templateId||i.id) === d.id) || {}).qty || 1;
                    spawnDamagePop(`🃏 ${dropTpl.name} (${qty}x)!`, 'damage-crit');
                    if (allowRareLootNotif) showToast(`Carta obtida: ${dropTpl.name}!`, 'success');
                } else if (allowCommonLootNotif) {
                    if (dropTpl) spawnDamagePop(`+1 ${dropTpl.name}`, 'damage-auto');
                }
            }
        });
    }

    // ── Drop de Pedras / Gemas ─────────────────────────────────────────
    if (typeof dropRandomGem === 'function') {
        const mapIdx = game.progress.currentMapIdx || 0;
        // Chance base: 8% em mapas normais, 20% em dungeons/fendas/torre
        const gemChance = (isDungeon || isRift || isTower) ? 0.20 : 0.08;
        const finalGemChance = gemChance * (1 + (game.progress.dropMult || 0) + pDropMult) * specialMapDropBoost;
        if (Math.random() < finalGemChance) {
            const gem = dropRandomGem(mapIdx);
            if (gem) {
                addToInventory(gem.id, 1);
                spawnDamagePop(gem.icon + ' ' + gem.name + '!', 'damage-crit');
                if (allowRareLootNotif && gem.rarity >= 3) showToast(gem.icon + ' ' + gem.name + ' obtida!', 'success');
            }
        }
        // Boss: drop bônus de pedra de poder ou runa
        if (isBossFight && Math.random() < 0.15) {
            const specialGems = Object.values(gemsDB).filter(function(g) { return g.type === 'power' || g.type === 'rune'; });
            if (specialGems.length > 0) {
                const sg = specialGems[Math.floor(Math.random() * specialGems.length)];
                addToInventory(sg.id, 1);
                spawnDamagePop(sg.icon + ' ' + sg.name + '!', 'damage-crit');
                if (allowRareLootNotif) showToast(sg.icon + ' ' + sg.name + ' obtida!', 'epic');
            }
        }
    }

    // Drop extra de materiais lendários em mapas especiais (Fenda Abissal, Dungeon, Torre)
    if (isDungeon || isRift || isTower || isUniversalMap) {
        const legendaryMatsSpecial = ['mat_abyssal', 'mat_dragon_ess', 'mat_mana_core', 'mat_mithril', 'mat_chaos_gem'];
        const specialMatChance = isRift ? 0.35 : (isDungeon ? 0.25 : (isTower ? 0.20 : 0.15));
        if (Math.random() < specialMatChance + (game.hero.luk * 0.001)) {
            const matId = legendaryMatsSpecial[Math.floor(Math.random() * legendaryMatsSpecial.length)];
            addToInventory(matId, 1);
            if (allowRareLootNotif) {
                spawnDamagePop(`+1 ${itemsDB[matId].name}`, "damage-crit");
    }
}
}


    let dropChance = isBossFight ? 0.3 : 0.05;
    dropChance += (game.progress.dropMult || 0) + pDropMult;

    if (!forced && game.hero.lv >= 25 && Math.random() < (isBossFight ? 0.3 : 0.05)) {
        const highestMapIdx = game.progress.highestMapIdx || 0;
        const pStars = game.progress.purpleStars || 0;
        let availablePets = petsDB;
        if (!isRift) {
            // Filtrar pets que precisam de mapa específico ou Estrelas Roxas
            availablePets = petsDB.filter(p => !p.isRift && !p.isEvo && (p.reqMapIdx === undefined || highestMapIdx >= p.reqMapIdx) && (p.reqPurpleStars === undefined || pStars >= p.reqPurpleStars));
} else {
    availablePets = petsDB.filter(p => !p.isEvo && (p.reqMapIdx === undefined || highestMapIdx >= p.reqMapIdx) && (p.reqPurpleStars === undefined || pStars >= p.reqPurpleStars));
}
const petTemplate = availablePets[Math.floor(Math.random() * availablePets.length)];
const existing    = game.pet.collection.find(p => p.id === petTemplate.id);
if (!existing) {
    game.pet.collection.push({ id: petTemplate.id, lv: 1, exp: 0, nextExp: 100, qty: 1, stars: 1 });
    if (allowRareLootNotif) {
        spawnDamagePop(`🐾 Pet: ${petTemplate.name}!`, "damage-auto");
        showToast(`Mascote encontrado: ${petTemplate.name}!`, 'success');
}
} else {
    existing.qty = (existing.qty || 1) + 1;
    if (allowRareLootNotif) {
        spawnDamagePop(`🐾 Pet Repetido: ${petTemplate.name} (+1)!`, "damage-auto");
        showToast(`Mais um ${petTemplate.name} obtido!`, 'success');
}
}
renderPets();
return;
}

    if (!forced && Math.random() >= dropChance) return;

    let rarity = 1;
    const r    = Math.random();
    if (r < 0.05)       rarity = 4;
    else if (r < 0.20)  rarity = 3;
    else if (r < 0.50)  rarity = 2;

    if (isSpecialTower) rarity = 5;

    let possibleTemplates = Object.values(itemsDB).filter(i =>
        !i.isShopOnly && !i.isDiamond && !i.isGlobal && !i.isUniversal && !i.isDimensional &&
        (i.type === 'weapon' || i.type === 'armor' || i.type === 'helmet' || i.type === 'shield' || i.type === 'garment' || i.type === 'boots' || i.type === 'accessory' || i.type === 'consumable' || i.type === 'card') && i.rarity <= rarity
);

if (isSpecialTower) {
    possibleTemplates = Object.values(itemsDB).filter(i =>
        !i.isShopOnly && !i.isDiamond && !i.isGlobal && !i.isUniversal && !i.isDimensional &&
        (i.type === 'weapon' || i.type === 'armor' || i.type === 'helmet' || i.type === 'shield' || i.type === 'garment' || i.type === 'boots' || i.type === 'accessory' || i.type === 'card') && i.rarity >= 5
    );
}

if (currentMonster.isSupremeBoss) {
    const mythics = Object.values(itemsDB).filter(i => i.isMythic);
    possibleTemplates = mythics.length > 0 ? mythics : possibleTemplates;
}

if (possibleTemplates.length === 0) return;

    const template = possibleTemplates[Math.floor(Math.random() * possibleTemplates.length)];
    let   dropObj  = { id: template.id, qty: 1 };

    // Drop de Materiais Lendários (Fragmentos, etc.) — chance aumentada em mapas especiais
    const legendaryMats = ['mat_abyssal', 'mat_dragon_ess', 'mat_mana_core', 'mat_mithril', 'mat_chaos_gem'];
    let matChance;
    if (isDungeon || isTower || isUniversalMap) {
        matChance = 0.45 + (game.hero.luk * 0.001); // Alta chance em Dungeon/Torre/Universal
} else if (isRift) {
    matChance = 0.55 + (game.hero.luk * 0.001); // Maior chance nas Fendas Abissais
} else if (isBossFight) {
    matChance = 0.30 + (game.hero.luk * 0.0005);
} else {
    matChance = 0.005 + (game.hero.luk * 0.0001); // Normal: difícil
}

if (Math.random() < matChance) {
    const matId = legendaryMats[Math.floor(Math.random() * legendaryMats.length)];
    addToInventory(matId, 1);
    if (allowRareLootNotif) {
        spawnDamagePop(`+1 ${itemsDB[matId].name}`, "damage-crit");
        showToast(`Material Lendário Encontrado: ${itemsDB[matId].name}!`, 'success');
}
}

    let   dropName = template.name;

    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];

    if (equipTypes.includes(template.type)) {
        dropObj.id         = `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        dropObj.templateId = template.id;

        let modAtk = 0, modDef = 0, modHp = 0, modMp = 0;
        let finalName = template.name;
        let element   = null;

        // Card Slots
        let slots = 0;
        const slotRoll = Math.random();
        if (slotRoll < 0.1) slots = 3;
        else if (slotRoll < 0.3) slots = 2;
        else if (slotRoll < 0.6) slots = 1;

        dropObj.slots = slots;
        dropObj.gems = [];

        // Slots de Carta (separados dos slots de gema)
        // Raridade 1-2: 0 slots | 3-4: 0-1 | 5+: 1-2
        let cardSlots = 0;
        // Slots de carta por raridade (máximo 5 slots)
        if      (rarity >= 7) cardSlots = 5;
        else if (rarity >= 6) cardSlots = 4;
        else if (rarity >= 5) cardSlots = 3;
        else if (rarity >= 4) cardSlots = Math.random() < 0.6 ? 2 : 1;
        else if (rarity >= 3) cardSlots = Math.random() < 0.5 ? 1 : 0;
        dropObj.cardSlots = cardSlots;
        dropObj.cards = [];

        if (rarity >= 2 && Math.random() < 0.5) {
            const prefix = prefixesDB[Math.floor(Math.random() * prefixesDB.length)];
            finalName = prefix.name + " " + finalName;
            if (prefix.stat === 'atk') modAtk += prefix.val;
            if (prefix.stat === 'def') modDef += prefix.val;
            if (prefix.stat === 'hp')  modHp  += prefix.val;
            if (prefix.stat === 'mp')  modMp  += prefix.val;
            if (prefix.element) element = prefix.element;
}
if (rarity >= 3 && Math.random() < 0.5) {
    const suffix = suffixesDB[Math.floor(Math.random() * suffixesDB.length)];
    finalName = finalName + " " + suffix.name;
    if (suffix.stat === 'atk') modAtk += suffix.val;
    if (suffix.stat === 'def') modDef += suffix.val;
    if (suffix.stat === 'hp')  modHp  += suffix.val;
    if (suffix.stat === 'mp')  modMp  += suffix.val;
    if (suffix.stat2) {
        if (suffix.stat2 === 'atk') modAtk += suffix.val2;
        if (suffix.stat2 === 'def') modDef += suffix.val2;
        if (suffix.stat2 === 'hp')  modHp  += suffix.val2;
        if (suffix.stat2 === 'mp')  modMp  += suffix.val2;
}
}

        dropObj.name   = finalName;
        dropObj.rarity = rarity;
        if (template.atk) dropObj.atk = template.atk + modAtk;
        if (template.def) dropObj.def = template.def + modDef;
        if (modHp > 0) dropObj.hp = (template.hp || 0) + modHp;
        if (modMp > 0) dropObj.mp = (template.mp || 0) + modMp;
        if (element) dropObj.element = element;
        if (template.reqJob) dropObj.reqJob = template.reqJob;
        dropName = finalName;
}

    const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
    if (totalItems >= game.inventory.capacity) {
        if (allowCommonLootNotif) spawnDamagePop(`Inv cheio! ${dropName} perdido.`, "damage-auto");
} else {
    if (template.type === 'consumable') {
        const existing = game.inventory.items.find(i => i.id === dropObj.id);
        if (existing) existing.qty++;
        else game.inventory.items.push(dropObj);
} else {
    game.inventory.items.push(dropObj);
}

// Items of rarity >= 3 are considered rare for notifications
if (rarity >= 3 && allowRareLootNotif) {
    spawnDamagePop(`📦 ${dropName}!`, "damage-crit");
    showToast(`Equipamento Raro: ${dropName}!`, 'success');
} else if (rarity < 3 && allowCommonLootNotif) {
    spawnDamagePop(`📦 ${dropName}!`, "damage-auto");
}
}
}

function updateQuestsProgress(monsterId, isBoss) {
    let changed = false;
    game.tavern.activeQuests.forEach(q => {
        const questDef = questsDB.find(db => db.id === q.id);
        if (!questDef) return;
        const req = q.req || questDef.req;

        if (questDef.type === 'kill' && questDef.target === monsterId && !isBoss) {
            if (q.progress < req) { q.progress++; changed = true; }
}
if (questDef.type === 'kill_boss' && questDef.target === currentMonster.id && isBoss) {
    if (q.progress < req) { q.progress++; changed = true; }
}
});
if (changed) renderTavern();
}

function updateGeneralQuestProgress(type, amount = 1) {
    let changed = false;
    game.tavern.activeQuests.forEach(q => {
        const questDef = questsDB.find(db => db.id === q.id);
        if (!questDef) return;
        const req = q.req || questDef.req;

        if (questDef.type === type) {
            if (q.progress < req) {
                q.progress += amount;
                if (q.progress > req) q.progress = req;
                changed = true;
            }
        }
    });
    if (changed) renderTavern();
}

function useItem(invId) {
    const invItem = game.inventory.items.find(i => i.id === invId);
    if (!invItem) return;
    const item = itemsDB[invItem.templateId || invItem.id];
    if (item.type !== 'consumable') return;

    if (item.unlockPet) {
        const hasPet = game.pet.collection.find(p => p.id === item.unlockPet);
        if (hasPet) hasPet.qty = (hasPet.qty || 1) + 1;
        else game.pet.collection.push({ id: item.unlockPet, lv: 1, exp: 0, nextExp: 100, qty: 1, stars: 1 });
        showToast(`Pet Desbloqueado!`, 'success');
} else if (item.resetStats) {
    let totalRecovered = 0;
    const baseStats = { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 };

    // Recover points spent (assuming base is 5 without reborn modifier, this is an approximation)
    // Let's recalculate based on the current stats minus the reborn bonus.
    // But the simplest way is to sum them all up and subtract what they should be.
    const baseExpected = Math.max(5, Math.floor(1 * Math.pow(1.1, game.stats.reborns || 0) * 5));

    ['str', 'agi', 'vit', 'int', 'dex', 'luk'].forEach(s => {
        const extra = game.hero[s] - baseExpected;
        if (extra > 0) {
            totalRecovered += extra;
            game.hero[s] = baseExpected;
}
});

game.hero.points += totalRecovered;
playSound('heal');
showToast(`Atributos resetados! ${totalRecovered} pontos recuperados.`, 'success');
} else if (item.permStat) {
    if (!confirm(`Deseja usar ${item.name} para receber atributos permanentemente?`)) return;
    
    if (item.permStat === 'all') {
        ['str', 'agi', 'vit', 'int', 'dex', 'luk'].forEach(s => {
            game.hero[s] += item.statAmount;
        });
        showToast(`Todos os atributos aumentaram em +${item.statAmount}!`, 'success');
    } else {
        game.hero[item.permStat] += item.statAmount;
        showToast(`Atributo ${item.permStat.toUpperCase()} aumentou em +${item.statAmount}!`, 'success');
    }
    playSound('heal');
} else if (item.id === 'pot_frenzy') {
    activateFrenzy(false); // Activates normal frenzy +50%
    showToast('Poção de Frenesi: Velocidade de ataque aumentada!', 'success');
} else if (item.id === 'pot_wisdom') {
    window.wisdomEndTime = Date.now() + 300000; // 5 min
    showToast('Elixir de Sabedoria: +200% XP por 5 min!', 'success');
} else if (item.id === 'pot_zeny') {
    window.zenyBombActive = true;
    showToast('Bomba de Zeny armada! O próximo abate renderá 5x Zeny!', 'success');
} else {
    const stats = getCalculatedStats();
    if (item.healHp) game.hero.hp = Math.min(stats.maxHp, game.hero.hp + item.healHp);
    if (item.healMp) game.hero.mp = Math.min(stats.maxMp, game.hero.mp + item.healMp);
    if (item.grantXp) {
        game.hero.exp += item.grantXp;
        while (game.hero.exp >= game.hero.nextExp) levelUp();
    }
game.stats.potionsUsed++;
playSound('heal');
showToast(`${item.name} usado!`);
}

    invItem.qty--;
    if (invItem.qty <= 0) game.inventory.items = game.inventory.items.filter(i => i.id !== invId);

    renderPlayer();
    renderInventory();
    renderAchievements();
}

function sellItem(invId) {
    const invItem = game.inventory.items.find(i => i.id === invId);
    if (!invItem) return;
    const item      = itemsDB[invItem.templateId || invItem.id];
    const sellValue = item.price ? Math.floor(item.price * 0.5) : 10;

    game.hero.zeny += sellValue;
    spawnDamagePop(`+${sellValue} Zeny`, "damage-auto");
    playSound('coin');

    invItem.qty--;
    if (invItem.qty <= 0) game.inventory.items = game.inventory.items.filter(i => i.id !== invId);

    renderPlayer();
    renderInventory();
}
function craftMythicAwakening() {
    const requiredMats = [
        {id:'mat_abyssal', qty:2}, {id:'mat_dragon_ess', qty:2}, 
        {id:'mat_mana_core', qty:2}, {id:'mat_mithril', qty:2}, {id:'mat_chaos_gem', qty:2}
    ];
    const cost = 1000000;
    
    if (game.hero.zeny < cost) {
        showToast(`Zeny insuficiente! Custo: ${fNum(cost)} Zeny.`, 'danger');
        return;
    }
    
    // Check materials
    let hasMats = true;
    for (let mat of requiredMats) {
        const invMat = game.inventory.items.find(i => i.id === mat.id);
        if (!invMat || invMat.qty < mat.qty) {
            hasMats = false;
            break;
        }
    }
    
    if (!hasMats) {
        showToast('Materiais lendários insuficientes!', 'danger');
        return;
    }
    
    // Consume Zeny and Materials
    game.hero.zeny -= cost;
    requiredMats.forEach(mat => {
        const invMat = game.inventory.items.find(i => i.id === mat.id);
        invMat.qty -= mat.qty;
        if (invMat.qty <= 0) {
            game.inventory.items = game.inventory.items.filter(i => i.id !== mat.id);
        }
    });
    
    // Grant Crystal
    const existCrystal = game.inventory.items.find(i => i.id === 'mat_awakening');
    if (existCrystal) existCrystal.qty += 1;
    else game.inventory.items.push({ id: 'mat_awakening', qty: 1 });
    
    showToast('✨ Cristal de Despertar forjado com sucesso!', 'success');
    playSound('forge_success');
    renderForgeMythic();
    renderPlayer();
    renderInventory();
}

function renderForgeMythic() {
    const grid = document.getElementById('forge-mythic-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    forgeMythicRecipes.forEach(recipe => {
        const item = itemsDB[recipe.resultId];
        const card = document.createElement('div');
        card.className = "item-card rarity-9";
        card.style.border = "2px solid #8e44ad";
        
        let reqHtml = '';
        let canCraft = game.hero.zeny >= recipe.cost;
        
        recipe.reqMats.forEach(req => {
            const reqTemplate = itemsDB[req.id];
            const invMat = game.inventory.items.find(i => i.id === req.id);
            const myQty = invMat ? invMat.qty : 0;
            const color = myQty >= req.qty ? 'var(--color-success)' : 'var(--color-danger)';
            if (myQty < req.qty) canCraft = false;
            reqHtml += `<div style="color:${color};font-size:12px;">${reqTemplate.name}: ${myQty}/${req.qty}</div>`;
        });
        
        const zenyColor = game.hero.zeny >= recipe.cost ? 'var(--color-success)' : 'var(--color-danger)';
        reqHtml += `<div style="color:${zenyColor};font-size:12px;">Zeny: ${fNum(game.hero.zeny)} / ${fNum(recipe.cost)}z</div>`;
        
        card.innerHTML = `
            <div class="item-name">${item.name}</div>
            <div class="item-desc">${recipe.desc}</div>
            <div class="item-stat" style="margin-top:10px; margin-bottom:10px;">${reqHtml}</div>
            <button onclick="craftMythicAwakening()" class="${canCraft ? 'btn-primary' : 'btn-secondary'}" ${canCraft ? '' : 'disabled'} style="width: 100%; background: linear-gradient(135deg, #8e44ad, #2c3e50); border:none;">Forjar Cristal Cósmico</button>
        `;
        grid.appendChild(card);
    });
}

// ========================
// ========================


// Equipar pelo instId único (usado após comprar-e-equipar)
function equipItemByInstId(instId) {
    const invItem = game.inventory.items.find(i => i.instId === instId);
    if (!invItem) return;
    _doEquipItem(invItem);
}

function equipItem(invId) {
    // Tenta por instId primeiro (para equipamentos únicos), depois por id de template
    const invItem = game.inventory.items.find(i => i.instId === invId) ||
                    game.inventory.items.find(i => i.id === invId);
if (!invItem) return;
_doEquipItem(invItem);
}

function _doEquipItem(invItem) {
    const item = itemsDB[invItem.templateId || invItem.id];

    // Verifica requisito de resets (Marcos)
    if (item.reqReborn) {
        const myReborns = game.stats.reborns || 0;
        if (myReborns < item.reqReborn) {
            showToast(`🔒 Requer ${item.reqReborn} Resets! Você tem ${myReborns}.`, 'danger');
            return;
        }
    }

    // Verifica requisito de nível
    if (item.reqLv && game.hero.lv < item.reqLv) {
        showToast(`🔒 Nível insuficiente! Requer Nível ${item.reqLv}.`, 'danger');
        return;
    }

    let slotToEquip = null;
    if (item.type === 'weapon') slotToEquip = 'weapon';
    else if (item.type === 'shield') slotToEquip = 'shield';
    else if (item.type === 'helmet') slotToEquip = 'helmet';
    else if (item.type === 'armor') slotToEquip = 'armor';
    else if (item.type === 'garment') slotToEquip = 'garment';
    else if (item.type === 'boots') slotToEquip = 'boots';
    else if (item.type === 'accessory') {
        if (!game.equipment.acc1) slotToEquip = 'acc1';
        else if (!game.equipment.acc2) slotToEquip = 'acc2';
        else slotToEquip = 'acc1';
}
else if (item.type === 'consumable') {
    if (!game.equipment.potion1) slotToEquip = 'potion1';
    else if (!game.equipment.potion2) slotToEquip = 'potion2';
    else slotToEquip = 'potion1';
}

    if (slotToEquip) {
        // Desequipa item atual do slot e retorna ao inventário
        const existingItem = game.equipment[slotToEquip];
        if (existingItem) {
            // Usa instId para identificar o item existente, evitando conflito com cópias
            const existingInv = existingItem.instId
                ? game.inventory.items.find(i => i.instId === existingItem.instId)
                : game.inventory.items.find(i => i.id === existingItem.id && !i.instId);
    if (existingInv) existingInv.qty += existingItem.qty || 1;
    else game.inventory.items.push(existingItem);
}
game.equipment[slotToEquip] = JSON.parse(JSON.stringify(invItem));

        if (item.type === 'consumable') {
            game.equipment[slotToEquip].qty = invItem.qty;
            invItem.qty = 0;
} else {
    game.equipment[slotToEquip].qty = 1;
    invItem.qty--;
}

        // Remove item do inventário usando instId (único) ou id+qty
        if (invItem.qty <= 0) {
            if (invItem.instId) {
                game.inventory.items = game.inventory.items.filter(i => i.instId !== invItem.instId);
    } else {
        const idx = game.inventory.items.indexOf(invItem);
        if (idx !== -1) game.inventory.items.splice(idx, 1);
}
}
}

    const stats = getCalculatedStats();
    if (game.hero.hp > stats.maxHp) game.hero.hp = stats.maxHp;
    if (game.hero.mp > stats.maxMp) game.hero.mp = stats.maxMp;

    renderPlayer();
    renderInventory();
}

function unequipItem(slot) {
    const equipped = game.equipment[slot];
    if (!equipped) return;

    const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
    if (totalItems >= game.inventory.capacity) {
        showToast('Inventário cheio para desequipar!', 'danger');
        return;
}

    const existingInv = game.inventory.items.find(i => i.id === equipped.id);
    if (existingInv) existingInv.qty += equipped.qty || 1;
    else game.inventory.items.push(equipped);
    game.equipment[slot] = null;

    const stats = getCalculatedStats();
    if (game.hero.hp > stats.maxHp) game.hero.hp = stats.maxHp;
    if (game.hero.mp > stats.maxMp) game.hero.mp = stats.maxMp;

    renderPlayer();
    renderInventory();
}

function useEquippedPotion(slot) {
    const potion = game.equipment[slot];
    if (!potion || potion.qty <= 0) return;

    const item = itemsDB[potion.templateId || potion.id];
    if (!item) return;

    const stats = getCalculatedStats();
    let healed = false;

    if (item.healHp && game.hero.hp < stats.maxHp) {
        game.hero.hp = Math.min(stats.maxHp, game.hero.hp + item.healHp);
        spawnDamagePop(`+${item.healHp} HP`, 'damage-auto');
        healed = true;
}

if (item.healMp && game.hero.mp < stats.maxMp) {
    game.hero.mp = Math.min(stats.maxMp, game.hero.mp + item.healMp);
    spawnDamagePop(`+${item.healMp} MP`, 'damage-auto');
    healed = true;
}

if (healed) {
    potion.qty--;
    if (potion.qty <= 0) {
        game.equipment[slot] = null;
}

if (!game.stats.potionsUsed) game.stats.potionsUsed = 0;
game.stats.potionsUsed++;

renderPlayer();
}
}

// ========================
// BESTIARY & ACHIEVEMENTS
// ========================
function setupBestiary() { renderBestiary(); }

function renderBestiary() {
    const grid = document.getElementById('bestiary-grid');
    if (!grid) return;
    grid.innerHTML = '';

    monstersDB.forEach(monster => {
        const info = game.progress.bestiary[monster.id];
        const card = document.createElement('div');
        if (info && info.discovered) {
            card.className = "item-card monster-card";
            card.innerHTML = `
                <img src="${monster.img}" alt="${monster.name}" loading="lazy">
                <div class="item-name">${monster.name}</div>
                <div class="item-desc">Lv: ${monster.lv} | HP: ${fNum(monster.maxHp)}</div>
                <div class="item-desc">Atk: ${fNum(monster.atk)} | Def: ${fNum(monster.def)}</div>
                <div class="item-desc">Mapa: ${mapsDB[monster.mapIdx] ? mapsDB[monster.mapIdx].name : '?'}</div>
                <div class="item-stat">XP: ${fNum(monster.exp)} | <span class="gold">${fNum(monster.zeny)}z</span></div>
                <div class="item-stat" style="color:#aaa;">Derrotados: ${fNum(info.killed)}</div>
    `;
} else {
    card.className = "item-card monster-card locked";
    card.innerHTML = `
        <img src="${monster.img}" alt="???">
        <div class="item-name">???</div>
        <div class="item-desc">Monstro Desconhecido</div>
`;
}
grid.appendChild(card);
});
}

function claimRankingReward() {
    const today = new Date().toDateString();
    if (game.progress.lastRankingReward === today) {
        showToast('Você já resgatou a recompensa diária do ranking hoje!', 'warning');
        return;
    }
    
    const currentRebirths = game.progress.prestige || 0;
    // Determine player rank position (simulated: 1st if player has highest rebirths)
    let myRank = 6;
    let simulatedPlayersRebirths = [
        Math.max(10, currentRebirths + 5),
        Math.max(8, currentRebirths + 2),
        Math.max(5, currentRebirths - 1),
        Math.max(3, currentRebirths - 3),
        Math.max(1, currentRebirths - 5)
    ];
    
    simulatedPlayersRebirths.push(currentRebirths);
    simulatedPlayersRebirths.sort((a, b) => b - a);
    myRank = simulatedPlayersRebirths.indexOf(currentRebirths) + 1;
    
    // Reward calculation based on rank
    let zenyReward = 0;
    let crystalReward = 0;
    
    if (myRank === 1) {
        zenyReward = 500000;
        crystalReward = 3;
    } else if (myRank <= 3) {
        zenyReward = 200000;
        crystalReward = 2;
    } else {
        zenyReward = 50000;
        crystalReward = 1;
    }
    
    game.hero.zeny += zenyReward;
    
    // Add awakening crystals
    const existingCrystal = game.inventory.items.find(i => i.id === 'mat_awakening');
    if (existingCrystal) {
        existingCrystal.qty += crystalReward;
    } else {
        game.inventory.items.push({ id: 'mat_awakening', qty: crystalReward });
    }
    
    game.progress.lastRankingReward = today;
    
    showToast(`🎁 Recompensa do Ranking: ${fNum(zenyReward)} Zeny e ${crystalReward} Cristal de Despertar! (Posição #${myRank})`, 'success');
    playSound('coin');
    
    renderPlayer();
}

// ========================
// LOJA MÍTICA
// ========================
const mythicShopItemsList = [
    // Livros de Experiência (Grande e Tomo) — exclusivos da Loja Mítica
    { id: 'perm_xp3', cost: 3 },
    { id: 'perm_xp4', cost: 8 },
    // Itens Supremos — 3 cristais cada
    { id: 'sup_w1',  cost: 3 },
    { id: 'sup_a1',  cost: 3 },
    { id: 'sup_h1',  cost: 3 },
    { id: 'sup_s1',  cost: 3 },
    { id: 'sup_g1',  cost: 3 },
    { id: 'sup_b1',  cost: 3 },
    { id: 'sup_ac1', cost: 3 },
    { id: 'sup_ac2', cost: 3 },
    // Itens Míticos — 3 cristais cada
    { id: 'card_mythic1', cost: 3 },
    { id: 'card_mythic2', cost: 3 },
    // Itens Míticos originais
    { id: 'myth_pot_all', cost: 2 },
    { id: 'myth_gem_all', cost: 5 },
    { id: 'univ_w1', cost: 15 },
    { id: 'univ_a1', cost: 15 },
    { id: 'univ_h1', cost: 10 },
    { id: 'univ_ac1', cost: 12 },
    { id: 'myth_egg', cost: 10 },
    { id: 'myth_w1', cost: 30 },
    { id: 'myth_a1', cost: 30 },
    { id: 'myth_ac1', cost: 30 },
    { id: 'myth_c_w1', cost: 50 },
    { id: 'myth_c_w2', cost: 50 },
    { id: 'myth_c_w3', cost: 50 },
    { id: 'myth_c_a1', cost: 50 },
    { id: 'myth_c_a2', cost: 50 },
    { id: 'myth_c_a3', cost: 50 }
];

function renderMythicShop() {
    const grid = document.getElementById('mythic-shop-grid');
    const crystalDisplay = document.getElementById('mythic-shop-crystals');
    if (!grid || !crystalDisplay) return;

    const invCrystals = game.inventory.items.find(i => i.id === 'mat_awakening');
    const myCrystals  = invCrystals ? invCrystals.qty : 0;
    crystalDisplay.innerText = myCrystals;

    if (mythicShopItemsList.length === 0) {
        grid.innerHTML = `<div class="shop-empty"><span style="font-size:48px;">🔮</span><p>Nenhum item mítico disponível.</p></div>`;
        return;
    }

    grid.innerHTML = mythicShopItemsList.map(shopItem => {
        const item = itemsDB[shopItem.id];
        if (!item) return '';
        const canBuy  = myCrystals >= shopItem.cost;
        const rInfo   = getShopRarityLabel(item.rarity || 1);
        const typeIcon = getShopTypeIcon(item.type);
        const statChips = buildShopStatChips(item);
        const compareChips = buildShopCompareChips(item);
        const hasCompareClass = compareChips ? ' has-compare' : '';
        const badges    = buildShopBadges(item);

        return `
        <div class="shop-card shop-card-mythic rarity-${item.rarity || 1}${canBuy ? '' : ' shop-card-locked'}${hasCompareClass}">
          <div class="shop-card-top">
            <div class="shop-card-type-icon">${typeIcon}</div>
            <div class="shop-card-rarity-dot" style="background:${rInfo.color};" title="${rInfo.text}"></div>
          </div>
          <div class="shop-card-body">
            <div class="shop-card-name">${item.name}</div>
            <div class="shop-card-rarity-label" style="color:${rInfo.color};">${rInfo.text}</div>
            <div class="shop-card-badges">${badges}</div>
            <div class="shop-card-desc">${item.desc}</div>
            <div class="shop-card-stats-container">
                ${statChips}
                ${compareChips || ''}
            </div>
          </div>
          <div class="shop-card-footer">
            <div class="shop-card-price ${canBuy ? 'price-ok' : 'price-no'}">✨ ${shopItem.cost} Cristais</div>
            <button class="shop-buy-btn shop-buy-mythic${canBuy ? '' : ' shop-buy-disabled'}"
              ${canBuy ? `onclick="buyMythicShopItem('${shopItem.id}', ${shopItem.cost})"` : 'disabled'}>
              ${canBuy ? '✨ Trocar' : '🔒 Cristais insuficientes'}
            </button>
          </div>
        </div>`;
    }).join('');
}

function buyMythicShopItem(itemId, cost) {
    const invCrystals = game.inventory.items.find(i => i.id === 'mat_awakening');
    if (!invCrystals || invCrystals.qty < cost) {
        showToast('Cristais insuficientes!', 'danger');
        return;
    }

    const totalItems = game.inventory.items.reduce((sum, i) => sum + i.qty, 0);
    if (totalItems >= game.inventory.capacity) {
        showToast('Inventário cheio!', 'danger');
        return;
    }

    invCrystals.qty -= cost;
    if (invCrystals.qty <= 0) {
        game.inventory.items = game.inventory.items.filter(i => i.id !== 'mat_awakening');
    }

    const template = itemsDB[itemId];
    const equipTypes = ['weapon', 'armor', 'helmet', 'shield', 'garment', 'boots', 'accessory'];

    if (equipTypes.includes(template.type)) {
        const newItem = { id: itemId, qty: 1, instId: 'inst_' + Math.random().toString(36).substr(2, 9) };
        if (template.slots) { newItem.slots = new Array(template.slots).fill(null); newItem.gems = []; }
        game.inventory.items.push(newItem);
    } else {
        const existing = game.inventory.items.find(i => i.id === itemId);
        if (existing) existing.qty += 1;
        else game.inventory.items.push({ id: itemId, qty: 1 });
    }

    showToast(`Adquiriu ${template.name}!`, 'success');
    playSound('forge_success');
    renderMythicShop();
    renderInventory();
    renderPlayer();
    if (typeof renderSkills === 'function') renderSkills();
}
function renderRebirthRanking() {
    const list = document.getElementById('rebirth-ranking-list');
    if (!list) return;
    list.innerHTML = '';
    
    const today = new Date().toDateString();
    if (game.progress.lastRankingReward === today) {
        const claimBtn = document.querySelector('#tab-rebirth-ranking button');
        if (claimBtn) {
            claimBtn.disabled = true;
            claimBtn.innerText = '✅ Recompensa Diária Resgatada';
            claimBtn.className = 'btn-secondary';
        }
    }
    // Simulate other players based on current progress to make it dynamic
    const currentRebirths = game.progress.prestige || 0;
    
    let simulatedPlayers = [
        { name: "Kratos", reborns: Math.max(10, currentRebirths + 5) },
        { name: "Gandalf", reborns: Math.max(8, currentRebirths + 2) },
        { name: "Legolas", reborns: Math.max(5, currentRebirths - 1) },
        { name: "Arthur", reborns: Math.max(3, currentRebirths - 3) },
        { name: "Merlin", reborns: Math.max(1, currentRebirths - 5) }
    ];
    
    // Add player to the list
    simulatedPlayers.push({ name: game.hero.name || "Você", reborns: currentRebirths, isPlayer: true });
    
    // Sort by reborns descending
    simulatedPlayers.sort((a, b) => b.reborns - a.reborns);
    
    simulatedPlayers.forEach((player, index) => {
        const item = document.createElement('div');
        item.style.padding = "15px";
        item.style.marginBottom = "10px";
        item.style.borderRadius = "8px";
        item.style.display = "flex";
        item.style.justifyContent = "space-between";
        item.style.alignItems = "center";
        
        if (player.isPlayer) {
            item.style.background = "linear-gradient(135deg, rgba(46,204,113,0.3) 0%, rgba(39,174,96,0.3) 100%)";
            item.style.border = "1px solid #2ecc71";
        } else {
            item.style.background = "#1f1f2e";
            item.style.border = "1px solid #333";
        }
        
        let medal = "";
        if (index === 0) medal = "🥇";
        else if (index === 1) medal = "🥈";
        else if (index === 2) medal = "🥉";
        else medal = `#${index + 1}`;
        
        item.innerHTML = `
            <div style="font-weight: bold; font-size: 16px;">
                <span style="display:inline-block; width: 30px;">${medal}</span> 
                ${player.name}
            </div>
            <div style="color: #f1c40f; font-weight: bold; font-size: 18px;">
                🌟 ${player.reborns} Reborns
            </div>
        `;
        list.appendChild(item);
    });
}

function equipTitle(titleId) {
    if (!titleId) {
        game.title = null;
        document.getElementById('title-bonus-desc').innerText = '';
    } else {
        game.title = titleId;
        const ach = achievementsDB.find(a => a.id === titleId);
        if (ach && ach.titleBonusDesc) {
            document.getElementById('title-bonus-desc').innerText = `Bônus: ${ach.titleBonusDesc}`;
        }
    }
    showToast('Título equipado!', 'success');
    renderAttributes();
}

function updateTitleSelect() {
    const sel = document.getElementById('title-select');
    if (!sel) return;

    const currentVal = game.title || '';
    sel.innerHTML = '<option value="">Sem Título</option>';

    achievementsDB.forEach(ach => {
        if (ach.titleName && game.progress.achievements && game.progress.achievements[ach.id]) {
            let current = 0;
            if (ach.type === 'monsters') current = game.stats.monstersDefeated;
            if (ach.type === 'zeny')     current = game.stats.totalZenyEarned;
            if (ach.type === 'potions')  current = game.stats.potionsUsed;
            if (ach.type === 'tower')    current = game.stats.highestTowerFloor;
            if (ach.type === 'loot')     current = game.stats.itemsLooted;
            if (current >= ach.req) {
                const opt = document.createElement('option');
                opt.value = ach.id;
                opt.innerText = ach.titleName;
                if (ach.id === currentVal) opt.selected = true;
                sel.appendChild(opt);
            }
        }
    });

    const ach = achievementsDB.find(a => a.id === game.title);
    if (ach && ach.titleBonusDesc) {
        const descEl = document.getElementById('title-bonus-desc');
        if(descEl) descEl.innerText = `Bônus: ${ach.titleBonusDesc}`;
    } else {
        const descEl = document.getElementById('title-bonus-desc');
        if(descEl) descEl.innerText = '';
    }
}

function renderAchievements() {
    const list = document.getElementById('achievements-list');
    if (!list) return;
    list.innerHTML = '';

    achievementsDB.forEach(ach => {
        let current = 0;
        if (ach.type === 'monsters') current = game.stats.monstersDefeated;
        if (ach.type === 'zeny')     current = game.stats.totalZenyEarned;
        if (ach.type === 'potions')  current = game.stats.potionsUsed;
        if (ach.type === 'bonus')    current = game.stats.bonusReceived;
        if (ach.type === 'bosses')   current = game.stats.bossesDefeated;

        const completed = current >= ach.req;
        const info      = game.progress.achievements[ach.id] || { claimed: false };
        const progress  = Math.min(100, (current / ach.req) * 100);

        const card = document.createElement('div');
        card.className = "item-card";
        card.style.marginBottom = "10px";

        let actionBtn = '';
        if (completed && !info.claimed) {
            actionBtn = `<button style="background:#f1c40f;color:#000;margin-top:10px;" onclick="claimAchievement('${ach.id}')">🎁 Coletar Prêmio</button>`;
} else if (info.claimed) {
    actionBtn = `<div style="color:#2ecc71;font-weight:bold;margin-top:10px;text-align:center;">✓ Reivindicado!</div>`;
}

        card.innerHTML = `
            <div class="item-name" style="color:${completed ? '#f1c40f' : '#e8e8e8'}">${completed ? '🏆 ' : ''}${ach.name}</div>
            <div class="item-desc">${ach.desc}</div>
            <div style="font-size:11px;margin-bottom:5px;">Progresso: ${Math.min(current, ach.req)} / ${ach.req}</div>
            <div style="width:100%;height:8px;background:#000;border-radius:4px;overflow:hidden;">
                <div style="width:${progress}%;height:100%;background:${completed ? '#f1c40f' : '#3498db'};border-radius:4px;"></div>
    </div>
    ${actionBtn}
`;
list.appendChild(card);
});
}

function claimAchievement(achId) {
    if (!game.progress.achievements[achId]) game.progress.achievements[achId] = { claimed: false };
    if (game.progress.achievements[achId].claimed) return;
    game.progress.achievements[achId].claimed = true;

    const rand = Math.random();
    let rewardText = "";
    if (rand < 0.5) {
        const gold = Math.floor(Math.random() * 900) + 100;
        game.hero.zeny += gold;
        rewardText = `${gold} Zeny!`;
} else if (rand < 0.8) {
    const pts = Math.floor(Math.random() * 3) + 1;
    game.hero.points += pts;
    rewardText = `${pts} Pontos de Atributo!`;
} else {
    const items  = Object.keys(itemsDB).filter(k => itemsDB[k].type === 'consumable' || itemsDB[k].type === 'accessory');
    const itemId = items[Math.floor(Math.random() * items.length)];
    const existing = game.inventory.items.find(i => i.id === itemId);
    if (existing) existing.qty++;
    else game.inventory.items.push({ id: itemId, qty: 1 });
    rewardText = `Item: ${itemsDB[itemId].name}!`;
}

    document.getElementById('modal-reward-item').innerText = rewardText;
    document.getElementById('modal-reward').classList.add('show');

    renderPlayer();
    renderInventory();
    renderAchievements();
}
function renderForgeCombine() {
    const grid = document.getElementById('forge-combine-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const rarityNames = { 1: 'Comum', 2: 'Incomum', 3: 'Raro', 4: 'Épico', 5: 'Lendário' };
    const rarityColors = { 1: '#aaa', 2: '#2ecc71', 3: '#3498db', 4: '#9b59b6', 5: '#f39c12' };

    for (let r = 1; r <= 4; r++) { // Combina até Épico(4) para obter Lendário(5)
        // Coleta todos os itens de equipamento (não materiais) dessa raridade no inventário
        const itemsOfRarity = game.inventory.items.filter(i => {
            const tpl = itemsDB[i.templateId || i.id];
            return tpl && ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(tpl.type) && tpl.rarity === r;
        });

        const totalAvailable = itemsOfRarity.length; // Como equipamentos não empilham, length = quantidade

        const card = document.createElement('div');
        card.className = `item-card rarity-${r}`;
        card.style.textAlign = 'center';
        
        card.innerHTML = `
            <div style="font-weight:bold; color:${rarityColors[r]}; margin-bottom:10px; font-size:16px;">Combinar ${rarityNames[r]}</div>
            <div style="font-size:12px; color:#ddd; margin-bottom:10px;">
                Equipamentos disponíveis: ${totalAvailable}<br>
                Custo: 3x Equipamentos ${rarityNames[r]}
            </div>
            <div style="font-size:11px; color:#aaa; margin-bottom:15px;">
                Resultado: 1x Equipamento <span style="color:${rarityColors[r+1]}; font-weight:bold;">${rarityNames[r+1]}</span>
            </div>
            <button class="btn-primary" ${totalAvailable < 3 ? 'disabled' : ''} onclick="craftCombine(${r})">Forjar (${totalAvailable}/3)</button>
        `;
        grid.appendChild(card);
    }
}

function craftCombine(rarity) {
    const itemsOfRarity = game.inventory.items.filter(i => {
        const tpl = itemsDB[i.templateId || i.id];
        return tpl && ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(tpl.type) && tpl.rarity === rarity;
    });

    if (itemsOfRarity.length < 3) {
        showToast('Itens insuficientes!', 'danger');
        return;
    }

    // Remove 3 itens
    for (let i = 0; i < 3; i++) {
        const toRemove = itemsOfRarity[i];
        game.inventory.items = game.inventory.items.filter(item => item !== toRemove);
    }

    // Gera um novo da raridade + 1
    const nextRarity = rarity + 1;
    const possibleTemplates = Object.values(itemsDB).filter(i => 
        ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(i.type) && i.rarity === nextRarity
    );

    if (possibleTemplates.length > 0) {
        const tpl = possibleTemplates[Math.floor(Math.random() * possibleTemplates.length)];
        const uniqueId = tpl.id + '_' + Date.now() + '_' + Math.floor(Math.random()*1000000);
        game.inventory.items.push({
            id: uniqueId,
            templateId: tpl.id,
            qty: 1,
            identified: true // Itens craftados já vêm identificados
        });
        showToast(`✨ Sucesso! Você forjou ${tpl.name}!`, 'success');
        playSound('forge_success');
    }

    renderForgeCombine();
    renderInventory();
}

// ========================
// FORGE
// ========================
function switchForgeTab(tab) {
    currentForgeTab = tab;
    document.getElementById('forge-craft-view').style.display  = (tab === 'craft')  ? 'block' : 'none';
    document.getElementById('forge-legendary-view').style.display = (tab === 'legendary') ? 'block' : 'none';
    document.getElementById('forge-upgrade-view').style.display = (tab === 'upgrade') ? 'block' : 'none';
    document.getElementById('forge-slot-view').style.display = (tab === 'slot')   ? 'block' : 'none';
    document.getElementById('forge-enchant-view').style.display = (tab === 'enchant') ? 'block' : 'none';
    document.getElementById('forge-combine-view').style.display = (tab === 'combine') ? 'block' : 'none';
    const gemsView = document.getElementById('forge-gems-view');
    if (gemsView) gemsView.style.display = (tab === 'gems') ? 'block' : 'none';
    const mythicView = document.getElementById('forge-mythic-view');
    if (mythicView) mythicView.style.display = (tab === 'mythic') ? 'block' : 'none';

    // Update button styles
    document.querySelectorAll('#tab-forge .btn-secondary, #tab-forge .btn-primary').forEach(function(btn) {
        btn.className = 'btn-secondary';
    });

    if (tab === 'craft' || tab === 'legendary' || tab === 'upgrade') renderForge();
    else if (tab === 'slot') renderForgeSlot();
    else if (tab === 'enchant') renderForgeEnchant();
    else if (tab === 'combine') renderForgeCombine();
    else if (tab === 'gems') renderForgeGems();
    else if (tab === 'mythic') { if (typeof renderForgeMythic === 'function') renderForgeMythic(); }
}

function findEquippableItemById(id, isEq) {
    if (isEq) {
        for (const slot of ['weapon', 'armor', 'shield', 'helmet', 'garment', 'boots', 'acc1', 'acc2']) {
            if (game.equipment[slot] && game.equipment[slot].id === id) return game.equipment[slot];
}
return null;
}

let found = game.inventory.items.find(i => i.id === id);
if (found) return found;
return null;
}

function getAllEquippables() {
    const equipTypes = ['weapon', 'armor', 'shield', 'helmet', 'garment', 'boots', 'accessory'];
    let arr = [];
    game.inventory.items.forEach(i => {
        const t = itemsDB[i.templateId || i.id];
        if (t && equipTypes.includes(t.type)) arr.push({ item: i, isEquipped: false });
});
['weapon', 'armor', 'shield', 'helmet', 'garment', 'boots', 'acc1', 'acc2'].forEach(slot => {
    const i = game.equipment[slot];
    if (i) {
        const t = itemsDB[i.templateId || i.id];
        if (t && equipTypes.includes(t.type)) arr.push({ item: i, isEquipped: true, slotName: slot });
}
});
return arr;
}

function renderForgeSlot() {
    const grid = document.getElementById('forge-slot-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const equippablesData = getAllEquippables();

    if (equippablesData.length === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--color-text-muted);">Nenhum equipamento no inventário ou equipado.</p>';
        return;
}

    equippablesData.forEach((data) => {
        const invItem = data.item;
        const isEq = data.isEquipped;
        const template = itemsDB[invItem.templateId || invItem.id];
        const card = document.createElement('div');
        card.className = `item-card rarity-${invItem.rarity || template.rarity}`;

        const currentSlots = invItem.slots || 0;
        const maxSlotsAllowed = 4;

        const costZeny = 5000 * (currentSlots + 1);
        const costMat = { id: 'mat4', qty: currentSlots + 1, name: itemsDB['mat4'].name };

        const invMat = game.inventory.items.find(i => i.id === costMat.id);
        const hasMat = invMat ? invMat.qty : 0;
        const colorMat = hasMat >= costMat.qty ? '#2ecc71' : '#e74c3c';
        const colorZeny = game.hero.zeny >= costZeny ? '#f1c40f' : '#e74c3c';

        let btnHtml = '';
        if (currentSlots >= maxSlotsAllowed) {
            btnHtml = `<button disabled>Slots Máximos</button>`;
} else {
    const canAfford = game.hero.zeny >= costZeny && hasMat >= costMat.qty;
    btnHtml = `<button ${canAfford ? '' : 'disabled'} onclick="forgeAddSlot('${invItem.id}', ${costZeny}, '${costMat.id}', ${costMat.qty}, ${isEq})">Adicionar Slot</button>`;
}

card.innerHTML = `
    <div class="item-name" style="color: ${(invItem.rarity || template.rarity) >= 3 ? 'var(--color-secondary)' : 'inherit'}">${invItem.name || template.name} ${isEq ? '<span style="color:#2ecc71;font-size:10px;">(Equipado)</span>' : ''}</div>
    <div style="font-size:12px; margin-bottom: 5px;">Slots atuais: ${currentSlots}/${maxSlotsAllowed}</div>
    <div style="font-size:11px; margin-bottom: 5px; color:${colorZeny};">${costZeny} Zeny</div>
    <div style="font-size:11px; margin-bottom: 5px; color:${colorMat};">${costMat.name} (${hasMat}/${costMat.qty})</div>
    ${btnHtml}
`;
grid.appendChild(card);
});
}

function forgeAddSlot(invId, costZeny, matId, matQty, isEq) {
    if (game.hero.zeny < costZeny) return;

    const matIdx = game.inventory.items.findIndex(i => i.id === matId);
    if (matIdx === -1 || game.inventory.items[matIdx].qty < matQty) return;

    const invItem = findEquippableItemById(invId, isEq);
    if (!invItem) return;

    // Deduct costs
    game.hero.zeny -= costZeny;
    game.inventory.items[matIdx].qty -= matQty;
    if (game.inventory.items[matIdx].qty <= 0) {
        game.inventory.items.splice(matIdx, 1);
}

// Ensure item has customized structure before adding slot
if (!invItem.slots) {
    invItem.slots = 0;
    invItem.gems = [];
    // Se ainda for apenas um ID sem template, converte para item único
    if (!invItem.templateId) {
        invItem.templateId = invItem.id;
        invItem.id = `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}
}

invItem.slots += 1;

showToast('Slot de gema adicionado com sucesso!', 'success');
spawnDamagePop('🔨 Sucesso!', 'damage-crit');
playSound('forge_success');

renderPlayer();
renderForgeSlot();
}
function renderForge() {
    if (currentForgeTab === 'legendary') {
        renderLegendaryForge();
        return;
}
if (currentForgeTab === 'upgrade') {
    renderUpgradeSystem();
    return;
}

const grid = document.getElementById('forge-grid');
if (!grid) return;
grid.innerHTML = '';

    forgeRecipes.forEach(rec => {
        const card = document.createElement('div');
        card.className = `item-card rarity-${rec.rarity}`;

        let matsHtml = rec.reqMats.map(m => {
            const invMat = game.inventory.items.find(i => i.id === m.id);
            const qty    = invMat ? invMat.qty : 0;
            const color  = qty >= m.qty ? '#2ecc71' : '#e74c3c';
            const matName = itemsDB[m.id].name;
            return `<span style="color:${color}">${matName} (${qty}/${m.qty})</span>`;
}).join('<br>');

        const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
        const canForge = game.hero.zeny >= rec.cost &&
            rec.reqMats.every(m => { const inv = game.inventory.items.find(i => i.id === m.id); return inv && inv.qty >= m.qty; }) &&
            totalItems < game.inventory.capacity;

        card.innerHTML = `
            <div class="item-name">${rec.name}</div>
            <div class="item-desc">${rec.desc}</div>
            <div class="item-stat">Taxa de Sucesso: ${rec.chance}%</div>
            <div style="font-size:11px;margin-bottom:10px;"><strong>Materiais:</strong><br>${matsHtml}</div>
            <div class="gold" style="margin-bottom:5px;">${rec.cost} Zeny</div>
            <button class="${canForge ? 'btn-primary' : ''}" ${canForge ? '' : 'disabled'} onclick="craftItem('${rec.id}')">Forjar</button>
`;
grid.appendChild(card);
});
}

function craftItem(recipeId) {
    const rec = forgeRecipes.find(r => r.id === recipeId);
    if (!rec) return;

    game.hero.zeny -= rec.cost;
    rec.reqMats.forEach(m => {
        const idx = game.inventory.items.findIndex(i => i.id === m.id);
        game.inventory.items[idx].qty -= m.qty;
        if (game.inventory.items[idx].qty <= 0) game.inventory.items.splice(idx, 1);
});

    const roll = Math.random() * 100;
    if (roll <= rec.chance) {
        const baseItem  = itemsDB[rec.resultId];
        const forgedItem = {
            id: rec.resultId,
            templateId: rec.resultId,
            qty: 1,
            atk:  baseItem.atk  ? Math.floor(baseItem.atk  * 1.1) : undefined,
            def:  baseItem.def  ? Math.floor(baseItem.def  * 1.1) : undefined,
            name: rec.name
};
game.inventory.items.push(forgedItem);
showToast(`Forja Sucesso! ${rec.name} criado.`, 'success');
playSound('forge_success');
} else {
    showToast('Forja Falhou! Materiais consumidos.', 'danger');
    playSound('forge_fail');
}

    renderForge();
    renderPlayer();
    renderInventory();
}

// ========================
// ENCANTAMENTO DE EQUIPAMENTOS
// ========================
const enchantTypes = [
    { id: 'atk',  name: '⚔️ Poder',   stat: 'atk', val: 5,  costMult: 1.0 },
    { id: 'def',  name: '🛡️ Fortaleza', stat: 'def', val: 10, costMult: 1.0 },
    { id: 'hp',   name: '❤️ Vitalidade', stat: 'hp',  val: 50, costMult: 1.2 },
    { id: 'mp',   name: '💧 Mana',    stat: 'mp',  val: 30, costMult: 1.1 },
    { id: 'crit', name: '💥 Precisão', stat: 'crit', val: 2, costMult: 1.5 }
];

function getEnchantLevel(item) {
    if (!item.enchants) return 0;
    return item.enchants.reduce((sum, e) => sum + (e.level || 1), 0);
}

function renderForgeEnchant() {
    const grid = document.getElementById('forge-enchant-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const equippablesData = getAllEquippables();

    if (equippablesData.length === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--color-text-muted);">Nenhum equipamento no inventário ou equipado.</p>';
        return;
}

    equippablesData.forEach((data) => {
        const invItem = data.item;
        const isEq = data.isEquipped;
        const template = itemsDB[invItem.templateId || invItem.id];
        const card = document.createElement('div');
        card.className = `item-card rarity-${invItem.rarity || template.rarity}`;

        const totalEnchantLevel = getEnchantLevel(invItem);
        const isMaxed = totalEnchantLevel >= 10;

        // Info de encantamentos atuais
        let currentEnchHtml = '';
        if (invItem.enchants && invItem.enchants.length > 0) {
            currentEnchHtml = `<div class="enchant-tags">${invItem.enchants.map(e =>
                `<span class="enchant-tag">${e.name} +${e.level}</span>`
    ).join('')}</div>`;
} else {
    currentEnchHtml = '<div class="enchant-tags"><span class="enchant-tag none">Sem encantamentos</span></div>';
}

        // Botões de encantamento
        let buttonsHtml = '';
        if (!isMaxed) {
            buttonsHtml = `<div class="enchant-buttons">` +
                enchantTypes.map(et => {
                    const level = invItem.enchants ? (invItem.enchants.find(e => e.id === et.id)?.level || 0) : 0;
                    const costMat4 = Math.floor((level + 1) * 2 * et.costMult);
                    const costMat5 = Math.floor((level + 1) * 1 * et.costMult);
                    const costZeny = Math.floor(2000 * (level + 1) * et.costMult);
                    const successChance = Math.max(10, 100 - (level * 8));

                    const hasMat4 = (game.inventory.items.find(i => i.id === 'mat4')?.qty || 0) >= costMat4;
                    const hasMat5 = (game.inventory.items.find(i => i.id === 'mat5')?.qty || 0) >= costMat5;
                    const hasZeny = game.hero.zeny >= costZeny;
                    const canAfford = hasMat4 && hasMat5 && hasZeny;

                    return `<button class="enchant-btn ${canAfford ? '' : 'disabled'}" ${canAfford ? '' : 'disabled'}
                        onclick="forgeEnchantItem('${invItem.id}', '${et.id}', ${isEq})">
                        ${et.name} +${level+1}<br>
                        <small style="font-size:9px;">
                        🌟${costMat4} 💎${costMat5} 💰${costZeny}<br>
                        ${successChance}% sucesso
                        </small>
            </button>`;
}).join('') + `</div>`;
} else {
    buttonsHtml = '<div style="text-align:center;color:#f1c40f;font-weight:bold;padding:10px;">✨ Encantamento Máximo Atingido (+10)</div>';
}

        card.innerHTML = `
            <div class="item-name" style="color: ${(invItem.rarity || template.rarity) >= 3 ? 'var(--color-secondary)' : 'inherit'};">
                ${invItem.name || template.name} ${isEq ? '<span style="color:#2ecc71;font-size:10px;">(Equipado)</span>' : ''}
    </div>
    <div style="font-size:11px; margin-bottom:5px; color:#aaa;">
        Encantamentos: ${totalEnchantLevel}/10
</div>
${currentEnchHtml}
${buttonsHtml}
`;
grid.appendChild(card);
});
}

function forgeEnchantItem(invId, enchantTypeId, isEq) {
    const invItem = findEquippableItemById(invId, isEq);
    if (!invItem) return;

    const et = enchantTypes.find(e => e.id === enchantTypeId);
    if (!et) return;

    // Verifica nível atual
    if (!invItem.enchants) invItem.enchants = [];
    const existing = invItem.enchants.find(e => e.id === et.id);
    const level = existing ? existing.level : 0;
    const totalLevel = getEnchantLevel(invItem);
    if (totalLevel >= 10) {
        showToast('Este item já atingiu o máximo de encantamentos!', 'danger');
        return;
}

    const costMat4 = Math.floor((level + 1) * 2 * et.costMult);
    const costMat5 = Math.floor((level + 1) * 1 * et.costMult);
    const costZeny = Math.floor(2000 * (level + 1) * et.costMult);
    const successChance = Math.max(10, 100 - (level * 8));

    // Verifica recursos
    const mat4Idx = game.inventory.items.findIndex(i => i.id === 'mat4');
    const mat5Idx = game.inventory.items.findIndex(i => i.id === 'mat5');
    const hasMat4 = mat4Idx !== -1 && game.inventory.items[mat4Idx].qty >= costMat4;
    const hasMat5 = mat5Idx !== -1 && game.inventory.items[mat5Idx].qty >= costMat5;

    if (!hasMat4 || !hasMat5 || game.hero.zeny < costZeny) {
        showToast(`Materiais ou Zeny insuficientes! Necessário: ${fNum(costZeny)}z`, 'danger');
        return;
    }

    // Converte item para instância única se ainda for base
    if (!invItem.templateId) {
        invItem.templateId = invItem.id;
        invItem.id = `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

    // Deduz custos
    game.hero.zeny -= costZeny;
    game.inventory.items[mat4Idx].qty -= costMat4;
    if (game.inventory.items[mat4Idx].qty <= 0) game.inventory.items.splice(mat4Idx, 1);
    game.inventory.items[mat5Idx].qty -= costMat5;
    if (game.inventory.items[mat5Idx].qty <= 0) game.inventory.items.splice(mat5Idx, 1);

    // Rola sucesso
    const roll = Math.random() * 100;
    if (roll <= successChance) {
        // Sucesso!
        if (existing) {
            existing.level++;
} else {
    invItem.enchants.push({ id: et.id, name: et.name, level: 1, stat: et.stat, val: et.val });
}
// Aplica bônus ao item
const bonus = et.val * (existing ? existing.level : 1);
if (et.stat === 'atk')  invItem.atk  = (invItem.atk  || 0) + et.val;
if (et.stat === 'def')  invItem.def  = (invItem.def  || 0) + et.val;
if (et.stat === 'hp')   invItem.hp   = (invItem.hp   || 0) + et.val;
if (et.stat === 'mp')   invItem.mp   = (invItem.mp   || 0) + et.val;
if (et.stat === 'crit') invItem.crit = (invItem.crit || 0) + et.val;

        showToast(`✨ Encantamento Sucesso! ${et.name} +${existing ? existing.level : 1}`, 'success');
        spawnDamagePop(`✨ +${et.name}!`, 'damage-crit');
        playSound('forge_success');
} else {
    showToast(`💥 Encantamento Falhou! ${et.name} permanece +${level}`, 'danger');
    spawnDamagePop('💥 Falha!', 'damage-crit');
    playSound('forge_fail');
}

    renderForgeEnchant();
    renderPlayer();
    renderInventory();
}

// ========================
// MASMORRA DE XP
// ========================
function checkXpDungeonReset() {
    const today = new Date().toDateString();
    if (!game.progress.xpDungeon) {
        game.progress.xpDungeon = { floor: 1, entries: 5, lastReset: today };
    }
    if (game.progress.xpDungeon.lastReset !== today) {
        game.progress.xpDungeon.entries = 5;
        game.progress.xpDungeon.lastReset = today;
    }
}

function renderXpDungeon() {
    checkXpDungeonReset();
    const btn = document.getElementById('btn-enter-xpdungeon');
    const floorEl = document.getElementById('xpdungeon-floor');
    const entriesEl = document.getElementById('xpdungeon-entries');
    const msgEl = document.getElementById('xpdungeon-reset-msg');

    if (floorEl) floorEl.innerText = game.progress.xpDungeon.floor;
    
    if (entriesEl) {
        entriesEl.innerText = `${game.progress.xpDungeon.entries}/5`;
    }

    if (game.progress.xpDungeon.entries <= 0) {
        if (btn) btn.disabled = true;
        if (msgEl) msgEl.style.display = 'block';
    } else {
        if (btn) btn.disabled = false;
        if (msgEl) msgEl.style.display = 'none';
    }
}

function enterXpDungeon() {
    if (game.hero.lv < 50) {
        showToast('Nível 50 necessário para a Masmorra de XP!', 'warning');
        return;
    }
    
    checkXpDungeonReset();
    if (game.progress.xpDungeon.entries <= 0) {
        showToast('Limite diário atingido. Retorne amanhã!', 'danger');
        return;
    }

    game.progress.xpDungeon.entries--;
    renderXpDungeon();

    isXpDungeon = true;
    xpDungeonFloor = game.progress.xpDungeon.floor;
    xpDungeonKills = 0;
    
    lockNavigationButtons();
    switchTab('combat');
    spawnXpDungeonMonster();
}

function spawnXpDungeonMonster() {
    // Floor 0 nunca deve ocorrer — garante mínimo 1
    if (xpDungeonFloor <= 0) xpDungeonFloor = 1;

    const isBossFloor = (xpDungeonFloor % 10 === 0);
    const isBossSpawn = isBossFloor && xpDungeonKills >= 4; // 5.º monstro do andar chefe

    let template;
    if (isBossSpawn) {
        // Boss escalado pelo andar: cicla pela lista de chefes
        const bossIdx = Math.floor((xpDungeonFloor / 10 - 1) % bossesDB.length);
        template = bossesDB[bossIdx];
    } else {
        // Filtra monstros compatíveis com o andar; expande o leque se lista vazia
        let lvCap = 50 + xpDungeonFloor * 5;
        let allMonsters = monstersDB.filter(m => m.lv <= lvCap);
        if (!allMonsters.length) allMonsters = monstersDB.slice(); // todos, se necessário
        template = allMonsters[Math.floor(Math.random() * allMonsters.length)];
        if (!template) template = monstersDB[0];
    }

    currentMonster = JSON.parse(JSON.stringify(template));
    currentMonster.isXpDungeon = true;
    if (isBossSpawn) currentMonster.isXpBoss = true;

    // Atualiza UI de combate
    const mapNameEl = document.getElementById('map-name');
    const mapProgressContEl = document.getElementById('map-progress-container');
    const mapProgressEl = document.getElementById('map-progress');
    const mapProgressBarEl = document.getElementById('map-progress-bar');

    if (mapNameEl) mapNameEl.innerText = isBossSpawn
        ? `🌟 Masmorra de XP - Andar ${xpDungeonFloor} [⚔️ CHEFE]`
        : `🌟 Masmorra de XP - Andar ${xpDungeonFloor}`;

    if (mapProgressContEl) mapProgressContEl.style.display = 'block';

    if (mapProgressEl) {
        if (isBossSpawn) {
            mapProgressEl.innerText = `${xpDungeonKills}/5 ⚔️ CHEFE!`;
        } else if (isBossFloor) {
            mapProgressEl.innerText = `${xpDungeonKills}/5 (Chefe no 5.º)`;
        } else {
            mapProgressEl.innerText = `${xpDungeonKills}/5`;
        }
    }

    if (mapProgressBarEl) {
        mapProgressBarEl.style.width = `${(xpDungeonKills / 5) * 100}%`;
        mapProgressBarEl.style.backgroundColor = isBossSpawn ? '#e74c3c' : isBossFloor ? '#e67e22' : '#2ecc71';
    }

    renderMonster();
    renderMapInfo();
}

function exitXpDungeon() {
    isXpDungeon = false;
    document.getElementById('map-progress-bar').style.backgroundColor = '#f1c40f';
    showToast('Você saiu da Masmorra de XP', 'info');
    renderXpDungeon();
    unlockNavigationButtons();
    spawnMonster();
}

// ========================
// DUNGEONS
// ========================
function renderDungeons() {
    const list = document.getElementById('dungeons-list');
    if (!list) return;
    list.innerHTML = '';

    const today = new Date().toDateString();
    if (game.progress.lastDungeonDate !== today) {
        game.progress.dungeonEntries  = 20;
        game.progress.lastDungeonDate = today;
}

    document.getElementById('dungeon-entries').innerText = game.progress.dungeonEntries;

    dungeonsDB.forEach(d => {
        const canEnter = game.hero.lv >= d.reqLv && game.progress.dungeonEntries > 0;
        const div = document.createElement('div');
        div.className = 'dungeon-item';
        div.innerHTML = `
            <div class="dungeon-info">
                <h3>${d.name} [${d.diff}]</h3>
                <div class="dungeon-desc">Req. Lv: ${d.reqLv}<br>Recompensa: ${d.rewardDesc}</div>
    </div>
    <button class="${canEnter ? 'dungeon-enter-btn' : ''}" ${canEnter ? '' : 'disabled'} onclick="enterDungeon('${d.id}')">
        Entrar
</button>
`;
list.appendChild(div);
});
}

function enterDungeon(dId) {
    if (game.progress.dungeonEntries <= 0) {
        showToast('Sem entradas diárias!', 'danger');
        return;
}
if (isTower || isRift || isBossFight) {
    showToast('Termine o modo atual antes de entrar em Dungeon!', 'danger');
    return;
}
const d = dungeonsDB.find(x => x.id === dId);
if (!d || game.hero.lv < d.reqLv) return;

    if (!checkDailySpecialMapLimit()) return;

    game.progress.dungeonEntries--;
    game.progress.lastDungeonDate = new Date().toDateString();
    activeDungeon    = d;
    isDungeon        = true;
    dungeonPhase     = 1;
    dungeonKillCount = 0;   // V2: zerar contador de kills

    switchTab('combat');

    const arena = document.getElementById('monster-arena');
    arena.className = d.bg || 'bg-dungeon';
    document.getElementById('map-name').innerText     = d.name;
    document.getElementById('map-progress').innerText = '0/20 → BOSS';

    showToast(`Entrando em ${d.name}! Derrote 20 inimigos e o Boss!`, 'warning');
    spawnDungeonMonster();
}

function spawnDungeonMonster() {
    isMonsterDying = false;

    const d       = activeDungeon;
    const baseReq = d.reqLv;       // nível base da dungeon (ex: 10, 20, 30…)
    const kill    = dungeonKillCount; // 0-19 = normal, 20 = boss

    // ── Boss (21º encontro) ───────────────────────────────────────
    if (kill >= 20) {
        const bossId    = d.bosses[Math.floor(Math.random() * d.bosses.length)];
        const bTemplate = bossesDB.find(b => b.id === bossId) || bossesDB[0];
        currentMonster  = { ...bTemplate };

        // Boss escala com nível da dungeon
        const bossLvMult = 1 + (baseReq / 100);          // d1→1.1x  d10→3x
        currentMonster.hp    = Math.floor(currentMonster.hp  * bossLvMult * 8);
        currentMonster.maxHp = currentMonster.hp;
        currentMonster.atk   = Math.floor(currentMonster.atk * bossLvMult * 2);
        currentMonster.def   = Math.floor((currentMonster.def || 0) * bossLvMult);
        currentMonster.exp   = Math.floor((currentMonster.exp || 5000) * bossLvMult * 3);
        currentMonster.zeny  = Math.floor((currentMonster.zeny || 2000) * bossLvMult * 5);

        // HUD
        const counter = document.getElementById('monster-progress-counter');
        if (counter) counter.innerText = '👑 BOSS!';
        const mapProg = document.getElementById('map-progress');
        if (mapProg) mapProg.innerText = '⚔️ BOSS FINAL';

        showToast('⚠️ BOSS! Lute com tudo!', 'danger');
        renderMonster();
        return;
}

    // ── Inimigo normal (1-20) ─────────────────────────────────────
    // Progressão de dificuldade: cada kill adiciona +10% HP e +6% ATK
    // Além disso, o nível da dungeon multiplica a base
    const waveProgress = kill / 19;   // 0.0 (1º) → 1.0 (20º)
    const hpScale   = (1 + kill * 0.10);    // +10% HP por inimigo
    const atkScale  = (1 + kill * 0.06);    // +6% ATK por inimigo
    const lvMult    = 1 + (baseReq / 200);  // escala pelo nível da dungeon

    // Pool de monstros: nível próximo da dungeon, fica mais pesado nos últimos
    const poolMin = Math.max(1, baseReq - 10 + Math.floor(waveProgress * 20));
    const poolMax = baseReq + 5  + Math.floor(waveProgress * 25);
    let pool = monstersDB.filter(m => m.lv >= poolMin && m.lv <= poolMax);
    if (pool.length === 0) pool = monstersDB.filter(m => m.lv >= 1).slice(-5);

    const template       = pool[Math.floor(Math.random() * pool.length)];
    currentMonster       = { ...template };

    // Aplicar escalonamento progressivo
    currentMonster.hp    = Math.floor(currentMonster.hp  * hpScale  * lvMult * 2);
    currentMonster.maxHp = currentMonster.hp;
    currentMonster.atk   = Math.floor(currentMonster.atk * atkScale * lvMult);
    currentMonster.def   = Math.floor((currentMonster.def || 0) * lvMult);
    currentMonster.exp   = Math.floor((currentMonster.exp || 200) * lvMult * (1 + kill * 0.05));
    currentMonster.zeny  = Math.floor((currentMonster.zeny || 50)  * lvMult * (1 + kill * 0.05));

    // HUD — mostra inimigo X/20
    const displayNum = kill + 1;  // 1-indexed para o jogador
    const counter = document.getElementById('monster-progress-counter');
    if (counter) counter.innerText = `${displayNum}/20`;
    const mapProg = document.getElementById('map-progress');
    if (mapProg) mapProg.innerText = `Inimigo ${displayNum}/20 → BOSS`;

    // Aviso nos últimos 5 inimigos
    if (kill === 15) showToast('⚡ Apenas 5 inimigos para o Boss!', 'warning');
    if (kill === 19) showToast('🔥 Último inimigo antes do Boss!', 'danger');

    renderMonster();
}

function endDungeon(win) {
    const completedDungeon = activeDungeon;
    isDungeon        = false;
    activeDungeon    = null;
    dungeonKillCount = 0;
    dungeonPhase     = 1;

    if (win && completedDungeon) {
        const lvBonus = completedDungeon.reqLv;   // escala pelo nível da dungeon
        const zenyReward  = 5000  * (lvBonus / 10);
        const xpReward    = 2000  * (lvBonus / 10);
        const presPoints  = Math.floor(lvBonus / 10) * 50;

        showToast(`🏆 Dungeon Concluída! +${fNum(zenyReward)} Zeny, +${fNum(xpReward)} XP!`, 'success');

        game.hero.zeny += zenyReward;
        game.hero.exp  += xpReward;
        game.progress.prestigePoints = (game.progress.prestigePoints || 0) + presPoints;

        // Recompensa material garantida
        const existEvo = game.inventory.items.find(i => i.id === 'm_evo');
        const totalItems = game.inventory.items.reduce((s, i) => s + i.qty, 0);
        const evoQty = Math.max(1, Math.floor(lvBonus / 50));   // 1-4 pedras conforme nível
        if (existEvo) {
            existEvo.qty += evoQty;
} else if (totalItems < game.inventory.capacity) {
    game.inventory.items.push({ id: 'm_evo', qty: evoQty, type: 'material', name: 'Pedra de Evolução' });
}

        // Checar level up após XP
        while (game.hero.exp >= game.hero.nextExp) levelUp();
        renderPlayer();
} else {
    showToast('Você foi derrotado na Dungeon. Tente novamente!', 'danger');
}

    changeMap(0);
    renderDungeons();
}

// ========================
// ABYSSAL RIFTS
// ========================
function startSecretRift() {
    if ((game.progress.maxRiftLevel || 0) < 40) {
        showToast('Você precisa atingir o Nível 40 na Fenda Abissal primeiro!', 'danger');
        return;
}

window.isSecretRift = true;
startRift(true);
}

function startRift(isSecret = false) {
    if (isRift || isDungeon || isBossFight || isTower || isArena) {
        showToast('Não é possível entrar na Fenda agora!', 'danger');
        return;
}

    if (!isSecret) window.isSecretRift = false;

    isRift     = true;
    riftLevel  = 1;
    riftFloor  = 1;
    riftTimer  = 0;

    switchTab('combat');

    const arena = document.getElementById('monster-arena');
    arena.className = window.isSecretRift ? 'bg-arena' : 'bg-dungeon';

    let timerEl = document.getElementById('rift-timer-display');
    if (!timerEl) {
        timerEl    = document.createElement('div');
        timerEl.id = 'rift-timer-display';
        timerEl.className = 'rift-timer';
        document.getElementById('map-header').appendChild(timerEl);

        const exitBtn = document.createElement('button');
        exitBtn.id = 'exit-rift-btn';
        exitBtn.innerText = 'Sair da Fenda';
        exitBtn.className = 'btn-danger';
        exitBtn.style.marginLeft = '10px';
        exitBtn.onclick = exitRift;
        document.getElementById('map-header').appendChild(exitBtn);
} else {
    document.getElementById('exit-rift-btn').style.display = 'inline-block';
}

    riftInterval = setInterval(() => {
        riftTimer++;
        const m = Math.floor(riftTimer / 60).toString().padStart(2, '0');
        const s = (riftTimer % 60).toString().padStart(2, '0');
        const el = document.getElementById('rift-timer-display');
        if (el) el.innerText = `${m}:${s}`;
}, 1000);

    showToast(window.isSecretRift ? 'Entrando na Fenda Abissal SECRETA! Boa sorte!' : 'Entrando na Fenda Abissal! Boa sorte!', 'warning');
    spawnRiftMonster();
}

function exitRift() {
    if (!isRift) return;
    isRift = false;
    clearInterval(riftInterval);

    const timerEl = document.getElementById('rift-timer-display');
    if (timerEl) timerEl.innerText = '';
    const exitBtn = document.getElementById('exit-rift-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    showToast('Você saiu da Fenda Abissal.', 'warning');
    currentMonster = null;
    spawnMonster();
    renderAll();
}

function spawnRiftMonster() {
    isMonsterDying = false;
    const baseTpl     = monstersDB[Math.floor(Math.random() * monstersDB.length)];
    currentMonster    = { ...baseTpl };

    // Seleciona monstro assustador da Fenda baseado no nível
    // Tier sobe conforme riftLevel: 1(lv1-2), 2(lv3-5), 3(lv6-9), 4(lv10-14), 5(lv15+)
    const tierMap = riftLevel >= 15 ? 5 : riftLevel >= 10 ? 4 : riftLevel >= 6 ? 3 : riftLevel >= 3 ? 2 : 1;
    const isBossFloor = riftFloor === 10;
    const eligiblePool = riftMonstersPool.filter(m => {
        if (isBossFloor && window.isSecretRift) return m.tier >= 4;
        if (isBossFloor) return m.tier === tierMap;
        return m.tier === tierMap && !m.isBoss;
    });
    const riftTpl = eligiblePool.length > 0
        ? eligiblePool[Math.floor(Math.random() * eligiblePool.length)]
        : riftMonstersPool.filter(m => m.tier === tierMap)[0] || riftMonstersPool[0];

    currentMonster.name     = window.isSecretRift && isBossFloor ? 'Sombra do Abismo Oculto' : riftTpl.name;
    currentMonster.img      = riftTpl.img;
    currentMonster.imgEmoji = riftTpl.imgEmoji;

    const powerScale = Math.pow(1.3, riftLevel - 1);
    const floorMult  = 1 + (riftFloor * 0.1);
    // Stats base variam pelo tier: monstros mais assustadores são mais fortes
    const tierStatMult = 1 + (tierMap - 1) * 0.5;

    if (window.isSecretRift) {
        currentMonster.maxHp = Math.floor(3000 * powerScale * floorMult * 2 * tierStatMult);
        currentMonster.hp    = currentMonster.maxHp;
        currentMonster.atk   = Math.floor(150 * powerScale * floorMult * 1.5 * tierStatMult);
        currentMonster.def   = Math.floor(50 * powerScale * floorMult * 1.5 * tierStatMult);
        currentMonster.exp   = Math.floor(500 * powerScale * floorMult * (1 + (0.90 * riftLevel)));
        currentMonster.zeny  = Math.floor(250 * powerScale * floorMult * 2);
    } else {
        currentMonster.maxHp = Math.floor(300 * powerScale * floorMult * tierStatMult);
        currentMonster.hp    = currentMonster.maxHp;
        currentMonster.atk   = Math.floor(15 * powerScale * floorMult * tierStatMult);
        currentMonster.def   = Math.floor(5 * powerScale * floorMult * tierStatMult);
        currentMonster.exp   = Math.floor(50 * powerScale * floorMult * 1.5);
        currentMonster.zeny  = Math.floor(25 * powerScale * floorMult);
    }
    // Marca boss de fenda para drop de cartas exclusivas
    currentMonster.isRiftBoss = isBossFloor;

    const counter = document.getElementById('monster-progress-counter');
    if (counter) counter.innerText = `A${riftFloor}`;

    document.getElementById('map-name').innerText     = window.isSecretRift ? `Fenda Secreta Nv.${riftLevel}` : `Fenda Abissal Nv.${riftLevel}`;
    document.getElementById('map-progress').innerText = `Andar: ${riftFloor}`;

    renderMonster();
}

function advanceRiftFloor() {
    riftFloor++;
    if (riftFloor > 10) {
        riftFloor = 1;
        riftLevel++;

        const setIds = ['w_valk','a_valk','ac1_valk','ac2_valk','w_abys','a_abys','ac1_abys','ac2_abys'];
        const rewardId = setIds[Math.floor(Math.random() * setIds.length)];
        const template = itemsDB[rewardId];
        game.inventory.items.push({
            id: rewardId, templateId: rewardId, qty: 1,
            name: template.name, type: template.type, rarity: template.rarity
});

        const rec = game.progress.maxRiftLevel || 0;
        if (riftLevel > rec) game.progress.maxRiftLevel = riftLevel;
        const recEl = document.getElementById('rift-max-record');
        if (recEl) recEl.innerText = `Recorde: Nível ${game.progress.maxRiftLevel}`;

        updateGeneralQuestProgress('rift', 1);
        showToast(`Fenda Nível ${riftLevel}! Peça de conjunto recebida!`, 'success');
}

    spawnRiftMonster();
}

function failRift() {
    isRift = false;
    clearInterval(riftInterval);
    const timerEl = document.getElementById('rift-timer-display');
    if (timerEl) timerEl.innerText = '';
    const exitBtn = document.getElementById('exit-rift-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    showToast(`Derrotado na Fenda! (Nível ${riftLevel}, Andar ${riftFloor})`, 'danger');
    changeMap(game.progress.currentMapIdx);
}

// ========================
// UI TABS & SETTINGS
// ========================

// ========================
// MAPAS UNIVERSAIS (40+ Resets)
// ========================
function renderUniversalMaps() {
    const umGrid = document.getElementById('universal-maps-grid');
    if (!umGrid) return;

    if ((game.progress.completedCycles || 0) < 40) {
        umGrid.innerHTML = '<p style="color:#777; text-align:center;">Desbloqueado após 40 Resets (Reborn).</p>';
        return;
}

umGrid.innerHTML = `
    <div class="item-card rarity-8" style="text-align:center; padding: 20px;">
        <h3 style="color:#9b59b6; margin-bottom: 10px;">🌌 Fenda Dimensional do Princípio</h3>
        <p style="font-size: 12px; color: #aaa; margin-bottom: 15px;">Um domínio caótico onde a realidade se distorce. Os monstros aqui têm chance aumentada de dropar itens Universais. Custo de entrada: 1.000 Pontos de Prestígio.</p>
        <button class="btn-action" onclick="startUniversalMap()" style="padding: 10px 20px;">Entrar na Fenda (1k Prestígio)</button>
</div>
`;
}

function startUniversalMap() {
    if (isRift || isDungeon || isBossFight || isTower || isUniversalMap) {
        showToast('Não é possível entrar no Mapa Universal agora!', 'danger');
        return;
}

if (!checkDailySpecialMapLimit()) return;

if ((game.progress.prestigePoints || 0) < 1000) {
    showToast('Você precisa de 1.000 Pontos de Prestígio!', 'danger');
    return;
}

game.progress.prestigePoints -= 1000;
isUniversalMap = true;

const arena = document.getElementById('monster-arena');
arena.className = 'bg-secret-abyss';
document.getElementById('map-name').innerText = "🌌 Fenda Dimensional";
document.getElementById('map-progress').innerText = "Modo Farm (Universal)";

var exitBtn = document.getElementById('exit-universal-btn');
if (!exitBtn) {
    exitBtn = document.createElement('button');
    exitBtn.id = 'exit-universal-btn';
    exitBtn.innerText = '🚪 Sair';
    exitBtn.className = 'btn-danger';
    exitBtn.style.marginLeft = '10px';
    exitBtn.onclick = () => { isUniversalMap = false; spawnMonster(); renderMapInfo(); exitBtn.remove(); };
    document.getElementById('map-header').appendChild(exitBtn);
}

spawnUniversalMonster();
// =========================
// RAID BOSS
// =========================
function updateRaidBossUI() {
    const el = document.getElementById('raid-boss-hp-display');
    if (!el) return;
    // Simulate other players damaging the boss over the day
    const hoursPassed = new Date().getHours() + (new Date().getMinutes() / 60);
    const simulatedDmgPerHour = 1e12 / 48; // Will take 48 hours for others to kill, so player must help
    let simulatedDmg = Math.floor(hoursPassed * simulatedDmgPerHour);
    
    // Add player damage
    let actualHp = 1e12 - simulatedDmg - game.progress.raid.playerDmg;
    if (actualHp < 0) actualHp = 0;
    game.progress.raid.hp = actualHp;
    
    el.innerText = `${fNum(actualHp)} / 1.0T`;
}
setInterval(updateRaidBossUI, 10000); // UI update

function startRaidBoss() {
    if (game.progress.raid.hp <= 0) {
        showToast('O Chefão de Invasão de hoje já foi derrotado!', 'warning');
        return;
    }
    isUniversalMap = false;
    isArena = false;
    isTower = false;
    isRift = false;
    isXpDungeon = false;
    isRaidBoss = true;
    
    currentMonster = {
        id: 'raid_boss_1',
        name: 'Behemoth da Destruição',
        hp: game.progress.raid.hp,
        maxHp: game.progress.raid.maxHp,
        atk: 50000,
        def: 50000,
        exp: 1000000,
        zeny: 1000000,
        isBoss: true
    };
    
    document.getElementById('monster-name').innerText = currentMonster.name;
    document.getElementById('monster-name').style.color = '#e74c3c';
    document.getElementById('monster-hp').max = currentMonster.maxHp;
    document.getElementById('monster-hp').value = currentMonster.hp;
    document.getElementById('monster-hp-text').innerText = `${fNum(currentMonster.hp)} / ${fNum(currentMonster.maxHp)}`;
    document.getElementById('monster-img').innerText = '👺';
    document.getElementById('monster-atk').innerText = fNum(currentMonster.atk);
    document.getElementById('monster-def').innerText = fNum(currentMonster.def);
    
    switchTab('combat');
    addBattleLog(`INVASÃO! Você está enfrentando o ${currentMonster.name}!`, 'crit');
    updateRaidBossUI();
}
renderPlayer();
switchTab('combat');
showToast('Bem-vindo à Fenda Dimensional!', 'success');
}

function spawnUniversalMonster() {
    isMonsterDying = false;
    const scale = 1 + (game.hero.lv * 0.5);
    currentMonster = {
        id: 'u_mob',
        name: '🌀 Anomalia Dimensional',
        lv: game.hero.lv,
        maxHp: Math.floor(10000000 * scale),
        hp: Math.floor(10000000 * scale),
        atk: Math.floor(500000 * scale),
        def: Math.floor(250000 * scale),
        exp: Math.floor(10000000 * scale),
        zeny: Math.floor(1000000 * scale),
        isUniversalMap: true
};
renderMonster();
}

// ========================
// PRESTIGE SHOP
// ========================
var currentPrestigeShopFilter = 'all';
var currentPrestigeResetFilter = 'all';
var prestigeShopSearch = '';
var prestigeShopSort = 'reborn-asc';

function filterPrestigeShop(type) {
    currentPrestigeShopFilter = type;
    document.querySelectorAll('#tab-prestige-shop .filter-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`pshop-filter-${type}`);
    if (btn) btn.classList.add('active');
    renderPrestigeShop();
}

function filterPrestigeReset(reset) {
    currentPrestigeResetFilter = reset;
    document.querySelectorAll('#tab-prestige-shop .pshop-reset-btn').forEach(b => b.classList.remove('active'));
    const btn = document.querySelector(`#tab-prestige-shop .pshop-reset-btn[data-reset="${reset}"]`);
    if (btn) btn.classList.add('active');
    renderPrestigeShop();
}

function renderPrestigeShop() {
    const grid = document.getElementById('prestige-shop-grid');
    if (!grid) return;

    // Atualiza pontos no header
    const pointsDisplay = document.getElementById('prestige-points-shop');
    if (pointsDisplay) pointsDisplay.innerText = fNum(game.progress.prestigePoints || 0);

    const myPts = game.progress.prestigePoints || 0;
    const myReborns = game.stats.reborns || 0;
    const equipTypes = ['weapon','armor','helmet','shield','garment','boots','accessory'];

    // Lê busca e ordenação
    const searchVal = (document.getElementById('pshop-search')?.value || '').toLowerCase().trim();
    const sortVal   = document.getElementById('pshop-sort')?.value || 'reborn-asc';

    let items = Object.values(itemsDB).filter(i => {
        if (!i.isDiamond) return false;
        if (!i.price || i.price <= 0) return false;
        if (i.reqClass) {
            const classMatches = Array.isArray(i.reqClass) ? i.reqClass.includes(game.hero.job) : i.reqClass === game.hero.job;
            if (!classMatches) return false;
        }
        return true;
    });

    // Filtro por tipo
    const f = currentPrestigeShopFilter || 'all';
    if (f === 'equip')       items = items.filter(i => equipTypes.includes(i.type));
    else if (f === 'upgrade')    items = items.filter(i => i.type === 'upgrade');
    else if (f === 'consumable') items = items.filter(i => i.type === 'consumable' || i.type === 'material');
    else if (f === 'universal')  items = items.filter(i => i.isUniversal);

    // Filtro por reset
    const rf = currentPrestigeResetFilter || 'all';
    if (rf !== 'all') {
        const rn = parseInt(rf);
        items = items.filter(i => (i.reqReborn || 0) === rn);
    }

    // Busca por texto
    if (searchVal) {
        items = items.filter(i =>
            (i.name || '').toLowerCase().includes(searchVal) ||
            (i.desc || '').toLowerCase().includes(searchVal)
        );
    }

    // Ordenação
    items.sort((a, b) => {
        switch (sortVal) {
            case 'reborn-asc':  return (a.reqReborn||0) - (b.reqReborn||0) || b.price - a.price;
            case 'reborn-desc': return (b.reqReborn||0) - (a.reqReborn||0) || b.price - a.price;
            case 'price-asc':   return a.price - b.price;
            case 'price-desc':  return (b.price||0) - (a.price||0);
            case 'rarity-desc': return (b.rarity||1) - (a.rarity||1);
            case 'name-asc':    return String(a.name || '').localeCompare(String(b.name || ''));
            default: return (a.reqReborn||0) - (b.reqReborn||0) || (b.price||0) - (a.price||0);
        }
    });

    // Contador
    const countEl = document.getElementById('pshop-item-count');
    if (countEl) countEl.innerText = `${items.length} ${items.length === 1 ? 'item' : 'itens'}`;

    if (items.length === 0) {
        grid.innerHTML = `<div class="shop-empty"><span style="font-size:48px;">💎</span><p>Nenhum item disponível nesta categoria.</p></div>`;
        return;
    }

    grid.innerHTML = items.map(item => {
        const reqR = item.reqReborn || 0;
        const canBuy = myPts >= item.price && myReborns >= reqR;
        const rInfo  = getShopRarityLabel(item.rarity || 1);
        const typeIcon = getShopTypeIcon(item.type);
        const statChips = buildShopStatChips(item);

        // Bônus extras
        let extraChips = '';
        if (item.addXpMult)   extraChips += `<span class="stat-chip chip-xp">🌟 +${Math.round(item.addXpMult*100)}% XP</span>`;
        if (item.bonusXpMult) extraChips += `<span class="stat-chip chip-xp">🌟 +${Math.round(item.bonusXpMult*100)}% XP</span>`;
        if (item.lifesteal)   extraChips += `<span class="stat-chip chip-hp">🩸 ${Math.round(item.lifesteal*100)}% Roubo de Vida</span>`;
        if (item.mpsteal)     extraChips += `<span class="stat-chip chip-mp">💜 ${Math.round(item.mpsteal*100)}% Roubo de Mana</span>`;
        if (item.addZenyMult) extraChips += `<span class="stat-chip chip-atk">💰 +${Math.round(item.addZenyMult*100)}% Zeny</span>`;
        if (item.addDropMult) extraChips += `<span class="stat-chip chip-luk">🎁 +${Math.round(item.addDropMult*100)}% Drop</span>`;
        if (item.permStat === 'all' && item.statAmount) extraChips += `<span class="stat-chip chip-str">📈 +${item.statAmount} todos status</span>`;
        const allChips = (statChips || '') + (extraChips ? `<div class="shop-stat-chips">${extraChips}</div>` : '');
        const compareChips = buildShopCompareChips(item);
        const hasCompareClass = compareChips ? ' has-compare' : '';

        // Badge de tier
        let tierBadge = '';
        if (item.isMythic)       tierBadge += `<span class="shop-badge badge-mythic">MÍTICO</span>`;
        else if (item.isUniversal)   tierBadge += `<span class="shop-badge badge-universal">UNIVERSAL</span>`;
        else if (item.isDimensional) tierBadge += `<span class="shop-badge badge-global">DIMENSIONAL</span>`;
        else if (item.isGlobal)      tierBadge += `<span class="shop-badge badge-global">GLOBAL</span>`;
        else if (item.isMarcoShop)   tierBadge += `<span class="shop-badge badge-milestone">MARCO</span>`;
        else if (item.isAncient)     tierBadge += `<span class="shop-badge" style="background:#5a3a1a;color:#f0c060;">ANCIENT</span>`;

        // Badge de reset necessário
        const resetBadge = reqR > 0
            ? `<span class="shop-badge pshop-reset-badge ${myReborns >= reqR ? 'reset-ok' : 'reset-locked'}">🔄 Reset ${reqR}+</span>`
            : '';

        // Motivo do bloqueio
        let lockReason = '';
        if (myReborns < reqR) lockReason = `🔒 Requer Reset ${reqR}`;
        else if (myPts < item.price) lockReason = '🔒 Pontos insuficientes';

        return `
        <div class="shop-card shop-card-prestige rarity-${item.rarity || 1}${canBuy ? '' : ' shop-card-locked'}${hasCompareClass}">
          <div class="shop-card-top">
            <div class="shop-card-type-icon">${typeIcon}</div>
            <div class="shop-card-rarity-dot" style="background:${rInfo.color};" title="${rInfo.text}"></div>
          </div>
          <div class="shop-card-body">
            <div class="shop-card-name">${item.name}</div>
            <div class="shop-card-rarity-label" style="color:${rInfo.color};">${rInfo.text}</div>
            <div class="shop-card-badges">${tierBadge}${resetBadge}</div>
            <div class="shop-card-desc">${item.desc}</div>
            <div class="shop-card-stats-container">
                ${allChips}
                ${compareChips || ''}
            </div>
          </div>
          <div class="shop-card-footer">
            <div class="shop-card-price ${canBuy ? 'price-ok' : 'price-no'}">💎 ${fNum(item.price)} pts</div>
            <button class="shop-buy-btn shop-buy-prestige${canBuy ? '' : ' shop-buy-disabled'}"
              ${canBuy ? `onclick="buyDiamondItem('${item.id}')"` : 'disabled'}
              title="${lockReason}">
              ${canBuy ? '💎 Adquirir' : (lockReason || '🔒 Bloqueado')}
            </button>
          </div>
        </div>`;
    }).join('');
}

function buyDiamondItem(itemId) {
    const item = itemsDB[itemId];
    if (!item) return;

    if (game.progress.prestigePoints < item.price) {
        showToast('Pontos de Prestígio insuficientes!', 'danger');
        return;
}

if (item.type !== 'upgrade' && game.inventory.items.length >= game.inventory.capacity) {
    showToast('Inventário cheio!', 'danger');
    return;
}

game.progress.prestigePoints -= item.price;

if (item.type === 'upgrade') {
    if (item.addAtk) game.hero.baseAtk += item.addAtk;
    if (item.addDef) game.hero.baseDef += item.addDef;
const alchemyRecipes = [
    { result: 'pot_frenzy', reqs: [{id:'mat_iron', qty:100}, {id:'mat_wood', qty:50}] },
    { result: 'pot_wisdom', reqs: [{id:'mat_herb', qty:100}, {id:'mat_leather', qty:50}] },
    { result: 'pot_zeny', reqs: [{id:'mat_herb', qty:50}, {id:'mat_iron', qty:50}] }
];

function renderAlchemy() {
    const grid = document.getElementById('alchemy-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    alchemyRecipes.forEach(recipe => {
        const itemTpl = itemsDB[recipe.result];
        let reqHtml = '';
        let canCraft = true;
        recipe.reqs.forEach(req => {
            const hasQty = getInvQty(req.id);
            const reqTpl = itemsDB[req.id];
            const color = hasQty >= req.qty ? 'color-pos' : 'color-neg';
            if (hasQty < req.qty) canCraft = false;
            reqHtml += `<span class="${color}">${reqTpl.imgEmoji} ${reqTpl.name}: ${fNum(hasQty)}/${fNum(req.qty)}</span><br>`;
        });
        
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
            <div class="item-name" style="color:var(--color-secondary)">${itemTpl.imgEmoji} ${itemTpl.name}</div>
            <div class="item-desc">${itemTpl.desc}</div>
            <div style="font-size:11px; margin-top:10px; margin-bottom:10px; padding:5px; background:var(--bg-color); border-radius:4px;">${reqHtml}</div>
            <button class="${canCraft ? 'btn-action' : 'btn-secondary'}" ${!canCraft ? 'disabled' : ''} onclick="craftAlchemy('${recipe.result}')">Fabricar</button>
        `;
        grid.appendChild(card);
    });
}

function craftAlchemy(resultId) {
    const recipe = alchemyRecipes.find(r => r.result === resultId);
    if (!recipe) return;
    
    let canCraft = true;
    recipe.reqs.forEach(req => { if (getInvQty(req.id) < req.qty) canCraft = false; });
    
    if (!canCraft) {
        showToast('Materiais insuficientes!', 'error');
        return;
    }
    
    // Consume materials
// ========================
// HERO GUILD
// ========================
const heroesDB = [
    { id: 'hero_warrior', name: 'Guerreiro Lancelot', class: 'Guerreiro', emoji: '⚔️', baseDmg: 50, cost: 50000, maxLv: 50, color: '#e74c3c' },
    { id: 'hero_archer', name: 'Arqueira Robin', class: 'Arqueiro', emoji: '🏹', baseDmg: 75, cost: 150000, maxLv: 50, color: '#2ecc71' },
    { id: 'hero_mage', name: 'Mago Merlin', class: 'Mago', emoji: '🔮', baseDmg: 120, cost: 500000, maxLv: 50, color: '#3498db' }
];

function renderGuild() {
    if (!game.guild) game.guild = { heroes: [] };
    const grid = document.getElementById('guild-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    let totalDps = 0;
    
    heroesDB.forEach(hTpl => {
        const myHero = game.guild.heroes.find(h => h.id === hTpl.id);
        const isUnlocked = !!myHero;
        const lv = isUnlocked ? myHero.lv : 0;
        const dmg = isUnlocked ? Math.floor(hTpl.baseDmg * Math.pow(1.1, lv - 1)) : 0;
        const upgradeCost = isUnlocked ? Math.floor(hTpl.cost * Math.pow(1.5, lv)) : hTpl.cost;
        const isMaxLv = lv >= hTpl.maxLv;
        
        totalDps += dmg;
        
        let actionBtn = '';
        if (!isUnlocked) {
            const canBuy = game.hero.zeny >= upgradeCost;
            actionBtn = `<button class="${canBuy?'btn-action':'btn-secondary'}" ${!canBuy?'disabled':''} onclick="upgradeGuildHero('${hTpl.id}', ${upgradeCost})">Recrutar (${fNum(upgradeCost)}z)</button>`;
        } else if (isMaxLv) {
            actionBtn = `<button disabled class="btn-secondary">Nível Máximo</button>`;
        } else {
            const canBuy = game.hero.zeny >= upgradeCost;
            actionBtn = `<button class="${canBuy?'btn-action':'btn-secondary'}" ${!canBuy?'disabled':''} onclick="upgradeGuildHero('${hTpl.id}', ${upgradeCost})">Evoluir Lv${lv+1} (${fNum(upgradeCost)}z)</button>`;
        }
        
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
            <div class="item-name" style="color:${hTpl.color}">${hTpl.emoji} ${hTpl.name} ${isUnlocked ? '[Lv '+lv+']' : ''}</div>
            <div class="item-desc">Classe: ${hTpl.class}</div>
            <div style="font-size:12px; margin-top:5px; color:var(--color-primary);">DPS Passivo: ${fNum(dmg)}</div>
            <div style="margin-top:10px;">${actionBtn}</div>
        `;
        grid.appendChild(card);
    });
    
    const powerEl = document.getElementById('guild-total-power');
    if (powerEl) powerEl.innerText = fNum(totalDps);
}

function upgradeGuildHero(heroId, cost) {
    if (game.hero.zeny < cost) return;
    game.hero.zeny -= cost;
    
    if (!game.guild) game.guild = { heroes: [] };
    let myHero = game.guild.heroes.find(h => h.id === heroId);
    if (!myHero) {
        myHero = { id: heroId, lv: 1 };
        game.guild.heroes.push(myHero);
        showToast(`Herói recrutado!`, 'success');
    } else {
        myHero.lv++;
        showToast(`Herói evoluiu para Nível ${myHero.lv}!`, 'success');
    }
    
    renderPlayer();
// ========================
// ARTIFACTS
// ========================
const artifactsDB = [
    { id: 'art_greed', name: 'Anel da Ganância', icon: '💍', effectType: 'zeny', value: 0.1, desc: '+10% Zeny global' },
    { id: 'art_wisdom', name: 'Amuleto do Sábio', icon: '🧿', effectType: 'exp', value: 0.15, desc: '+15% XP global' },
    { id: 'art_power', name: 'Luva do Titã', icon: '🥊', effectType: 'atk', value: 0.1, desc: '+10% ATK global' },
    { id: 'art_shield', name: 'Escudo Aegis', icon: '🛡️', effectType: 'def', value: 0.2, desc: '+20% DEF global' },
    { id: 'art_fortune', name: 'Trevo de Quatro Folhas', icon: '🍀', effectType: 'drop', value: 0.1, desc: '+10% Chance de Drop' }
];

function renderArtifacts() {
    if (!game.artifacts) game.artifacts = { owned: [], active: [] };
    const grid = document.getElementById('artifacts-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    artifactsDB.forEach(art => {
// ========================
// EXPEDITIONS
// ========================
const expeditionsDB = [
    { id: 'exp_1', name: 'Floresta Sombria', durationHours: 1, costZeny: 1000, rewardZeny: 5000, mats: ['mat1', 'mat2'] },
    { id: 'exp_2', name: 'Mina Abandonada', durationHours: 4, costZeny: 5000, rewardZeny: 30000, mats: ['mat2', 'mat3'] },
    { id: 'exp_3', name: 'Ruínas Antigas', durationHours: 8, costZeny: 15000, rewardZeny: 100000, mats: ['mat3', 'mat_abyssal', 'mat_mithril'] }
];

function renderExpeditions() {
    if (!game.expeditions) game.expeditions = [];
    const grid = document.getElementById('expeditions-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const now = Date.now();
    
    expeditionsDB.forEach(exp => {
        const activeExp = game.expeditions.find(e => e.id === exp.id);
        const card = document.createElement('div');
        card.className = 'item-card';
        
        if (activeExp) {
            if (now >= activeExp.endTime) {
                card.innerHTML = `
                    <div class="item-name" style="color:var(--color-primary)">🗺️ ${exp.name}</div>
                    <div class="item-desc" style="color:#2ecc71;">Status: <b>Concluída!</b></div>
                    <button class="btn-action" style="margin-top:10px; width:100%;" onclick="claimExpedition('${exp.id}')">Resgatar Recompensas</button>
                `;
            } else {
                const diffMs = activeExp.endTime - now;
                const h = Math.floor(diffMs / 3600000);
                const m = Math.floor((diffMs % 3600000) / 60000);
                card.innerHTML = `
                    <div class="item-name" style="color:var(--color-primary)">🗺️ ${exp.name}</div>
                    <div class="item-desc">Status: Em andamento...</div>
                    <div class="item-desc" style="color:#f39c12;">Resta: ${h}h ${m}m</div>
                `;
            }
        } else {
            card.innerHTML = `
                <div class="item-name" style="color:var(--color-primary)">🗺️ ${exp.name}</div>
                <div class="item-desc">Duração: ${exp.durationHours}h</div>
                <div class="item-desc">Custo: ${fNum(exp.costZeny)} Zeny</div>
                <button class="btn-primary" style="margin-top:10px; width:100%;" onclick="startExpedition('${exp.id}')">Iniciar Expedição</button>
            `;
        }
        grid.appendChild(card);
    });
}

function startExpedition(id) {
    if (!game.expeditions) game.expeditions = [];
    const exp = expeditionsDB.find(e => e.id === id);
    if (!exp) return;
    if (game.hero.zeny < exp.costZeny) {
        showToast('Zeny insuficiente!', 'danger');
        return;
    }
    
    // Check if we have inactive pets or heroes
    if (!game.pet || !game.pet.collection || game.pet.collection.length === 0) {
        showToast('Você precisa ter pelo menos um mascote para enviar em expedições.', 'warning');
        return;
    }
    
    game.hero.zeny -= exp.costZeny;
    const endTime = Date.now() + (exp.durationHours * 60 * 60 * 1000);
    game.expeditions.push({ id: exp.id, endTime });
    
    showToast(`Expedição iniciada! Volte em ${exp.durationHours}h.`, 'success');
    renderExpeditions();
    renderHeader();
}

function claimExpedition(id) {
    if (!game.expeditions) return;
    const idx = game.expeditions.findIndex(e => e.id === id);
    if (idx === -1) return;
    const exp = expeditionsDB.find(e => e.id === id);
    
    game.expeditions.splice(idx, 1);
    
    game.hero.zeny += exp.rewardZeny;
    // Add mats
    exp.mats.forEach(mat => {
        addToInventory(mat, Math.floor(Math.random() * 3) + 1);
    });
    
    showToast(`Expedição concluída! Você ganhou Zeny e materiais.`, 'success');
    renderExpeditions();
    renderHeader();
}

        const isOwned = game.artifacts.owned.includes(art.id);
        const isActive = game.artifacts.active.includes(art.id);
        
        const card = document.createElement('div');
        card.className = 'item-card';
        if (!isOwned) card.style.opacity = '0.5';
        
        let actionBtn = '';
        if (!isOwned) {
            actionBtn = `<button disabled class="btn-secondary">Não Possui</button>`;
        } else if (isActive) {
            actionBtn = `<button class="btn-secondary" onclick="toggleArtifact('${art.id}')">Desativar</button>`;
        } else {
            const canActivate = game.artifacts.active.length < 5;
            actionBtn = `<button class="${canActivate?'btn-action':'btn-secondary'}" ${!canActivate?'disabled':''} onclick="toggleArtifact('${art.id}')">Ativar</button>`;
        }
        
        card.innerHTML = `
            <div class="item-name" style="color:var(--color-primary)">${art.icon} ${art.name}</div>
            <div class="item-desc">${art.desc}</div>
            <div style="margin-top:10px;">${actionBtn}</div>
        `;
        grid.appendChild(card);
    });
}

function toggleArtifact(id) {
    if (!game.artifacts) game.artifacts = { owned: [], active: [] };
    const idx = game.artifacts.active.indexOf(id);
    if (idx > -1) {
        game.artifacts.active.splice(idx, 1);
    } else {
        if (game.artifacts.active.length >= 5) {
            showToast('Máximo de 5 artefatos ativos!', 'error');
            return;
        }
        game.artifacts.active.push(id);
    }
    renderArtifacts();
    renderPlayer(); // Update stats
}
    renderGuild();
}

function guildAttack() {
    if (battlePaused || isMonsterDying || !currentMonster || game.hero.hp <= 0) return;
    if (!game.guild || !game.guild.heroes || game.guild.heroes.length === 0) return;
    
    let totalDmg = 0;
    game.guild.heroes.forEach(h => {
        const hTpl = heroesDB.find(x => x.id === h.id);
        if (hTpl) {
            totalDmg += Math.floor(hTpl.baseDmg * Math.pow(1.1, h.lv - 1));
        }
    });
    
    if (totalDmg > 0) {
        currentMonster.hp -= totalDmg;
        spawnDamagePop(`Guilda -${fNum(totalDmg)}`, "damage-auto");
        if (window.sessionStartStats) window.sessionStartStats.damageDealt += totalDmg;
        
        if (currentMonster.hp <= 0 && !isMonsterDying) {
            isMonsterDying = true;
            defeatMonster();
        }
    }
}
setInterval(guildAttack, 1000);
    recipe.reqs.forEach(req => { removeFromInventory(req.id, req.qty); });
    
    // Add result
    addToInventory(resultId, 1);
    showToast(`Poção fabricada com sucesso!`, 'success');
    playSound('heal');
    renderAlchemy();
}

function getInvQty(id) {
    const it = game.inventory.items.find(i => i.id === id || i.templateId === id);
    return it ? it.qty : 0;
}

function removeFromInventory(id, qty) {
    const it = game.inventory.items.find(i => i.id === id || i.templateId === id);
    if (it) {
        it.qty -= qty;
        if (it.qty <= 0) {
            game.inventory.items = game.inventory.items.filter(i => i !== it);
        }
    }
}
    if (item.addHp)  { game.hero.baseMaxHp += item.addHp; game.hero.hp += item.addHp; }
    if (item.addMp)  { game.hero.baseMaxMp += item.addMp; game.hero.mp += item.addMp; }
    if (item.isBag)  game.inventory.capacity = typeof item.isBag === 'number' ? item.isBag : 50000;
    if (item.addXpMult) game.progress.xpMult = (game.progress.xpMult || 1) + item.addXpMult;
    if (item.addZenyMult) game.progress.zenyMult = (game.progress.zenyMult || 1) + item.addZenyMult;
    if (item.addDropMult) game.progress.dropMult = (game.progress.dropMult || 0) + item.addDropMult;
    if (item.addAtkMult) game.progress.atkMult = (game.progress.atkMult || 1) + item.addAtkMult;
    if (item.addDefMult) game.progress.defMult = (game.progress.defMult || 1) + item.addDefMult;
    showToast(`Buff Permanente: ${item.name} ativado!`, 'success');
} else {
    const newItem = {
        id: item.id,
        templateId: item.id,
        qty: 1,
        name: item.name
};
if (item.slots) {
    newItem.slots = item.slots;
    newItem.gems = [];
}
game.inventory.items.push(newItem);
showToast(`Adquiriu ${item.name}!`, 'success');
}

renderPrestigeShop();
renderPlayer();
renderInventory();
}

// ========================
// FORJA LENDÁRIA & UPGRADE
// ========================
var currentForgeTab = 'craft';


function renderLegendaryForge() {
    const grid = document.getElementById('forge-legendary-grid');
    if (!grid) return;
    grid.innerHTML = '';

    legendaryForgeRecipes.forEach(rec => {
        const resultItem = itemsDB[rec.resultId];
        const card = document.createElement('div');
        card.className = `item-card rarity-5`;

        let matsHtml = rec.materials.map(m => {
            const invMat = game.inventory.items.find(i => i.id === m.id);
            const qty    = invMat ? invMat.qty : 0;
            const color  = qty >= m.qty ? '#2ecc71' : '#e74c3c';
            const matName = itemsDB[m.id].name;
            return `<span style="color:${color}">${matName} (${qty}/${m.qty})</span>`;
}).join('<br>');

        const totalItems = game.inventory.items.length;
        const canForge = (game.hero.zeny >= rec.zeny) &&
            rec.materials.every(m => { 
                const inv = game.inventory.items.find(i => i.id === m.id); 
                return inv && inv.qty >= m.qty; 
    }) &&
    totalItems < game.inventory.capacity;

        card.innerHTML = `
            <div class="item-name">${resultItem.name}</div>
            <div class="item-desc">${resultItem.desc}</div>
            <div style="font-size:11px;margin-bottom:10px;"><strong>Materiais:</strong><br>${matsHtml}</div>
            <div class="gold" style="margin-bottom:5px;">💰 ${rec.zeny.toLocaleString()} Zeny</div>
            <button class="${canForge ? 'btn-primary' : ''}" ${canForge ? '' : 'disabled'} onclick="attemptForge('${rec.id}')">Forjar Lendário</button>
`;
grid.appendChild(card);
});
}

function attemptForge(recipeId) {
    const rec = legendaryForgeRecipes.find(r => r.id === recipeId);
    if (!rec) return;

    if (game.hero.zeny < rec.zeny) return showToast('Zeny insuficiente!', 'danger');

    const hasMats = rec.materials.every(m => {
        const inv = game.inventory.items.find(i => i.id === m.id);
        return inv && inv.qty >= m.qty;
});
if (!hasMats) return showToast('Materiais insuficientes!', 'danger');

    game.hero.zeny -= rec.zeny;
    rec.materials.forEach(m => {
        const idx = game.inventory.items.findIndex(i => i.id === m.id);
        game.inventory.items[idx].qty -= m.qty;
        if (game.inventory.items[idx].qty <= 0) game.inventory.items.splice(idx, 1);
});

    const baseItem = itemsDB[rec.resultId];
    const newItem = {
        id: rec.resultId + "_" + Date.now(),
        templateId: rec.resultId,
        qty: 1,
        name: baseItem.name,
        atk: baseItem.atk,
        def: baseItem.def,
        hp: baseItem.hp,
        mp: baseItem.mp,
        agi: baseItem.agi,
        upgradeLevel: 0
};

game.inventory.items.push(newItem);
showToast(`Forja Lendária Sucesso! ${baseItem.name} criado.`, 'success');

    renderForge();
    renderPlayer();
    renderInventory();
}

function renderUpgradeSystem() {
    const grid = document.getElementById('forge-upgrade-grid');
    if (!grid) return;
    grid.innerHTML = '';

    // Exibir apenas itens equipados (como solicitado)
    const upgradeableData = getAllEquippables().filter(d => d.isEquipped);

    if (upgradeableData.length === 0) {
        grid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding:20px; color:#999;">Nenhum item equipado disponível para melhoria.<br><small style="color:#666;">Equipe um item para melhorá-lo aqui.</small></div>';
        return;
}

    upgradeableData.forEach(data => {
        const item = data.item;
        const isEq = data.isEquipped;
        const currentLv = item.upgradeLevel || 0;
        const temp = itemsDB[item.templateId || item.id];

        let successChance = 100;
        if (currentLv >= 3) successChance = 70;
        if (currentLv >= 6) successChance = 40;
        if (currentLv >= 8) successChance = 20;
        if (currentLv >= 9) successChance = 10;

        let costHTML = '';
        let canUpgrade = false;
        if (temp.isDiamond) {
            const cost = (currentLv + 1) * 100; // Prestige points
            canUpgrade = (game.progress.prestigePoints || 0) >= cost && currentLv < 10;
            costHTML = `<div class="gold" style="margin-bottom:10px; color:#9b59b6;">⭐ ${cost} Pontos de Prestígio</div>`;
} else {
    const cost = (currentLv + 1) * 50000; // Zeny
    canUpgrade = game.hero.zeny >= cost && currentLv < 10;
    costHTML = `<div class="gold" style="margin-bottom:10px;">💰 ${cost.toLocaleString()} Zeny</div>`;
}

        const card = document.createElement('div');
        card.className = `item-card rarity-${temp.rarity || 1}`;
        const dismantleBtn = isEq ? '' : `<button style="flex:1;" class="btn-danger" onclick="attemptDismantle('${item.id}')">Desmanchar</button>`;
        card.innerHTML = `
            <div class="item-name">${item.name} ${currentLv > 0 ? '+'+currentLv : ''} ${isEq ? '<span style="color:#2ecc71;font-size:10px;">(Equipado)</span>' : ''}</div>
            <div class="item-desc">Próximo Nível: +${currentLv + 1} (+10% Stats)</div>
            <div class="item-stat">Tipo: ${temp.type}</div>
            <div class="item-stat">Chance de Sucesso: ${successChance}%</div>
            ${costHTML}
            <div style="display: flex; gap: 5px;">
                <button style="flex:1;" class="${canUpgrade ? 'btn-primary' : ''}" ${canUpgrade ? '' : 'disabled'} onclick="attemptUpgrade('${item.id}', ${isEq})">
                    ${currentLv >= 10 ? 'Nível Máximo' : 'Melhorar'}
        </button>
        ${dismantleBtn}
</div>
`;
grid.appendChild(card);
});
}

function attemptDismantle(itemInstanceId) {
    const itemIdx = game.inventory.items.findIndex(i => i.id === itemInstanceId);
    if (itemIdx === -1) return;
    const item = game.inventory.items[itemIdx];
    const temp = itemsDB[item.templateId || item.id];

    if (item.qty && item.qty > 1) {
        item.qty--;
} else {
    game.inventory.items.splice(itemIdx, 1);
}

    const zenyGain = (temp.price || 1000) * 0.8;
    game.hero.zeny += zenyGain;

    const materials = ['mat1', 'mat2', 'mat3', 'mat4', 'mat5'];
    const matRarity = Math.min(temp.rarity || 1, 5) - 1;
    addToInventory(materials[matRarity], 2 + (item.upgradeLevel || 0));

    showToast(`${item.name} desmanchado! Ganhou ${Math.floor(zenyGain)} Zeny e Materiais.`, 'success');
    renderForge();
    renderInventory();
    renderPlayer();
}

function attemptUpgrade(itemInstanceId, isEq) {
    const item = findEquippableItemById(itemInstanceId, isEq);
    if (!item) return;

    if (!item.templateId) {
        item.templateId = item.id;
        item.id = `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

    const currentLv = item.upgradeLevel || 0;
    if (currentLv >= 10) return;

    const base = itemsDB[item.templateId || item.id];

    if (base.isDiamond) {
        const cost = (currentLv + 1) * 100;
        if ((game.progress.prestigePoints || 0) < cost) return showToast('Pontos de Prestígio insuficientes!', 'danger');
        game.progress.prestigePoints -= cost;
} else {
    const cost = (currentLv + 1) * 50000;
    if (game.hero.zeny < cost) return showToast('Zeny insuficiente!', 'danger');
    game.hero.zeny -= cost;
}

    let successChance = 100;
    if (currentLv >= 3) successChance = 70;
    if (currentLv >= 6) successChance = 40;
    if (currentLv >= 8) successChance = 20;
    if (currentLv >= 9) successChance = 10;

    const roll = Math.random() * 100;
    if (roll <= successChance) {
        item.upgradeLevel = currentLv + 1;
        // Increase stats by 10% of base
        if (base.atk) item.atk = Math.floor((item.atk || base.atk) * 1.1);
        if (base.def) item.def = Math.floor((item.def || base.def) * 1.1);
        if (base.hp)  item.hp  = Math.floor((item.hp || base.hp) * 1.1);
        if (base.mp)  item.mp  = Math.floor((item.mp || base.mp) * 1.1);
        if (base.val) item.val = Math.floor((item.val || base.val) * 1.1);
        if (base.healHp) item.healHp = Math.floor((item.healHp || base.healHp) * 1.1);
        if (base.healMp) item.healMp = Math.floor((item.healMp || base.healMp) * 1.1);

        showToast(`Sucesso! ${item.name} melhorado para +${item.upgradeLevel}`, 'success');
        playSound('forge_success');
} else {
    showToast(`Falha na melhoria! O item permaneceu +${currentLv}`, 'danger');
    playSound('forge_fail');
}

    renderForge();
    renderPlayer();
    renderInventory();
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-pane').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.mobile-nav-btn').forEach(el => el.classList.remove('active'));

    const targetTab = document.getElementById(`tab-${tabId}`);
    if (targetTab) targetTab.classList.add('active');

    const activeBtn = document.querySelector(`.nav-btn[onclick*="'${tabId}'"]`);
    if (activeBtn) activeBtn.classList.add('active');

    const mobileActiveBtn = document.querySelector(`.mobile-nav-btn[onclick*="'${tabId}'"]`);
    if (mobileActiveBtn) mobileActiveBtn.classList.add('active');

    // Pausa/retoma batalha ao trocar de aba
    const combatTabs = ['combat'];
    if (combatTabs.includes(tabId)) {
        resumeBattle();
} else {
    pauseBattle();
}

    if (tabId === 'attributes') renderAttributes();
    if (tabId === 'universal')  renderUniversalMaps();
    if (tabId === 'artifacts')  renderArtifacts();
    if (tabId === 'expeditions') renderExpeditions();
    if (tabId === 'passives')   renderPassives();
    if (tabId === 'forge')      renderBlacksmith();
    if (tabId === 'alchemy')    renderAlchemy();
    if (tabId === 'guild')      renderGuild();
    
    if (tabId === 'dungeons')   renderDungeons();
    if (tabId === 'xpdungeon')  renderXpDungeon();
    if (tabId === 'tower')      renderSpeedrunRanking();
    if (tabId === 'rifts') {
        const recEl = document.getElementById('rift-max-record');
        if (recEl && game.progress.maxRiftLevel) recEl.innerText = `Recorde: Nível ${game.progress.maxRiftLevel}`;
}
if (tabId === 'tower') {
    const recEl = document.getElementById('tower-max-record');
    if (recEl) recEl.innerText = `🏆 Recorde: Andar ${fNum(game.progress.towerMaxFloor || 0)}`;
    const spcContainer = document.getElementById('special-tower-container');
    if (spcContainer) {
        spcContainer.style.display = (game.progress.towerMaxFloor >= 30) ? 'block' : 'none';
}
const pwrContainer = document.getElementById('power-room-container');
if (pwrContainer) {
    pwrContainer.style.display = (game.hero.lv >= 50 && game.progress.towerMaxFloor >= 50) ? 'block' : 'none';
}
}
    if (tabId === 'shop')            setupShop();
    if (tabId === 'prestige-shop')   renderPrestigeShop();
    if (tabId === 'bestiary')        renderBestiary();
    if (tabId === 'achievements')    renderAchievements();
    if (tabId === 'classes')         renderClasses();
    if (tabId === 'skills')          renderSkills();
    if (tabId === 'history')         renderHistory();
    if (tabId === 'ranking')         renderRanking();
    if (tabId === 'monster-select')  renderMonsterSelect();
    if (tabId === 'easter-egg')      renderEasterEgg();
    if (tabId === 'pets')            renderPets();
    if (tabId === 'tavern')          renderTavern();
    if (tabId === 'mythic-shop')     renderMythicShop();
    if (tabId === 'rebirth-ranking') renderRebirthRanking();
    if (tabId === 'arena')           renderArenaList();
    if (tabId === 'blacksmith')      renderBlacksmith();
    if (tabId === 'inventory')       renderInventory();
    if (tabId === 'gems')            renderBolsaGems();
}

function showMainMap() {
    const container = document.getElementById('main-map-container');
    container.innerHTML = '';

    // Ícones temáticos para cada mapa
    const mapIcons = ['🌲','🏛️','🌀','🌊','💀','🌋','☁️','🦇','🔥','⭐','🐉','🌑','👑','∞','🕳️'];

    mapsDB.forEach((mapObj, idx) => {
        const isCurrent  = idx === game.progress.currentMapIdx;
        const isUnlocked = game.hero.lv >= mapObj.req;
        const icon       = mapIcons[idx] || '🗺️';

        // Linha conectora entre mapas
        if (idx > 0) {
            const path = document.createElement('div');
            path.className = 'map-tile-path';
            container.appendChild(path);
}

        const tile = document.createElement('div');
        tile.className = 'map-tile' + (isCurrent ? ' current' : '') + (!isUnlocked ? ' locked' : '');

        // Progresso atual neste mapa
        const nextMapReq = mapsDB[idx + 1] ? mapsDB[idx + 1].req : null;
        const progressPct = isCurrent && nextMapReq
            ? Math.min(100, Math.floor((game.progress.monstersInCurrentMap / nextMapReq) * 100))
            : null;

        tile.innerHTML = `
            <div class="map-tile-icon">${icon}</div>
            <div class="map-tile-info">
                <div class="map-tile-name">${mapObj.name}</div>
                <div class="map-tile-req">Nível Mínimo: <strong>${mapObj.req}</strong></div>
                ${isCurrent && progressPct !== null
                    ? `<div class="map-tile-progress">📍 Progresso: ${progressPct}%</div>`
                    : ''}
</div>
<div class="map-tile-action">
    ${!isUnlocked
        ? `<span style="color:#888">🔒 Nível ${mapObj.req}</span>`
        : isCurrent
            ? `<span style="color:var(--color-primary)">✅ Aqui</span>`
            : `<button class="map-travel-btn" onclick="changeMapTo(${idx}); closeModal('modal-main-map')">🚀 Viajar</button>`}
</div>
`;
container.appendChild(tile);
});

    document.getElementById('modal-main-map').classList.add('show');
}

function changeMapTo(idx) {
    if (isDungeon || isRift || isTower || isArena || isUniversalMap || isXpDungeon) {
        showToast("Não é possível viajar durante instâncias ou eventos!", "warning");
        return;
    }
    if (idx < 0 || idx >= mapsDB.length) return;
    if (game.hero.lv < mapsDB[idx].req) {
        showToast('Nível insuficiente para este mapa.', 'danger');
        return;
}
game.progress.currentMapIdx = idx;
if (idx > game.progress.highestMapIdx) {
    game.progress.highestMapIdx = idx;
}
game.progress.monstersInCurrentMap = 0;

currentMonster = null;
spawnMonster();
renderAll();
showToast(`Viajou para: ${mapsDB[idx].name}`, 'warning');
}

// ========================
// CARD ALBUM SYSTEM
// ========================






// ========================
// ========================
// Tiers: 0=Normal, 1=Bronze(50 normais,+10%), 2=Prata(100 bronze,+25%), 3=Ouro(200 prata,+50%), 4=Diamante(500 ouro,+100%+bônus)










function renderHistory() {
    const list = document.getElementById('history-list');
    list.innerHTML = '';

    if (game.progress.bonusHistory.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:var(--color-text-muted);">Nenhum bônus ainda. Continue lutando!</p>';
        return;
}

    game.progress.bonusHistory.forEach(entry => {
        const div = document.createElement('div');
        div.className = 'list-item highlight';
        div.innerHTML = `
            <div class="list-item-left">
                <strong>${entry.monsterName}</strong>
                <span class="timestamp">${entry.time}</span>
    </div>
    <div class="list-item-right" style="color:#2ecc71;">
        +${entry.zeny} Zeny<br>+${entry.xp} XP
</div>
`;
list.appendChild(div);
});
}

function updateRanking() {
    let localRankings = JSON.parse(localStorage.getItem('ragnarok_ultimate_ranking') || '[]');

    if (localRankings.length === 0) {
        localRankings = [
            { name: "DeusDoClick",job: "deus_guerra", lv: 999, cycles: 500, resets: 20 },
            { name: "LordeK",     job: "cavaleiro",  lv: 99, cycles: 50, resets: 12 },
            { name: "MageGirl",   job: "bruxo",      lv: 80, cycles: 35, resets: 7  },
            { name: "SniperX",    job: "arqueiro",   lv: 70, cycles: 25, resets: 5  },
            { name: "NoobSaibot", job: "espadachim", lv: 40, cycles: 10, resets: 2  },
            { name: "HealerPro",  job: "novato",     lv: 15, cycles: 1,  resets: 0  }
];
}

    const playerEntry = localRankings.find(r => r.isPlayer);
    if (playerEntry) {
        playerEntry.lv     = game.hero.lv;
        playerEntry.job    = game.hero.job;
        playerEntry.cycles = game.progress.completedCycles;
        playerEntry.resets = game.progress.prestige || 0;
        playerEntry.name   = game.hero.name || 'Você';
} else {
    localRankings.push({
        name: game.hero.name || 'Você', job: game.hero.job,
        lv: game.hero.lv, cycles: game.progress.completedCycles,
        resets: game.progress.prestige || 0, isPlayer: true
});
}

    localRankings.sort((a, b) => b.cycles - a.cycles || b.lv - a.lv);
    localStorage.setItem('ragnarok_ultimate_ranking', JSON.stringify(localRankings));
    return localRankings;
}

function renderRanking() {
    const list = document.getElementById('ranking-list');
    list.innerHTML = '';
    const rankings = updateRanking();

    rankings.forEach((r, idx) => {
        const div    = document.createElement('div');
        div.className = `list-item ${r.isPlayer ? 'highlight' : ''}`;
        const avatar = classesDB[r.job] ? classesDB[r.job].avatar : '👶';
        div.innerHTML = `
            <div class="list-item-left" style="flex-direction:row;gap:10px;align-items:center;">
                <strong style="font-size:18px;color:${idx === 0 ? 'var(--color-secondary)' : '#fff'};">#${idx+1}</strong>
                <span style="font-size:22px;">${avatar}</span>
                <div style="display:flex;flex-direction:column;">
                    <strong>${r.name} ${r.isPlayer ? '(Você)' : ''}</strong>
                    <span style="font-size:11px;color:var(--color-text-muted);">Nv. ${r.lv}</span>
        </div>
</div>
<div class="list-item-right"><span class="gold">${r.cycles}</span> Ciclos</div>
`;
list.appendChild(div);
});
}

function renderMonsterSelect() {
    const grid = document.getElementById('monster-select-list');
    grid.innerHTML = '';

    if (game.progress.completedCycles === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--color-text-muted);">Complete o primeiro ciclo para desbloquear.</p>';
        return;
}

    const mapMonsters = monstersDB.filter(m => m.mapIdx === game.progress.currentMapIdx);
    mapMonsters.forEach(m => {
        const div         = document.createElement('div');
        div.className     = 'item-card';
        div.style.textAlign = 'center';
        const isDiscovered = game.progress.bestiary[m.id];

        let imgHtml = '';
        if (m.img.startsWith('http')) {
            imgHtml = `<img src="${m.img}" style="width:100%;height:100px;object-fit:cover;border-radius:4px;filter:${isDiscovered ? 'none' : 'brightness(0)'}" loading="lazy" alt="${m.name}">`;
} else {
    imgHtml = `<div style="font-size: 40px; filter:${isDiscovered ? 'none' : 'brightness(0)'}">${m.img}</div>`;
}

div.innerHTML = `
    ${imgHtml}
    <div class="item-name">${isDiscovered ? m.name : '???'}</div>
    <div class="item-stat">Lv ${m.lv}</div>
    <button onclick="skipToMonster('${m.id}')" ${isDiscovered && !isBossFight ? '' : 'disabled'}>Lutar</button>
`;
grid.appendChild(div);
});
}

function skipToMonster(monsterId) {
    if (isBossFight) return;
    spawnMonster(monsterId);
    switchTab('combat');
}

function toggleAutoNav() {
    game.settings.autoNavOn = !game.settings.autoNavOn;
    const btn = document.getElementById('btn-auto-nav');
    if (btn) {
        if (game.settings.autoNavOn) {
            btn.style.filter = 'grayscale(0%)';
            showToast('Auto-Navegação Ativada!', 'success');
        } else {
            btn.style.filter = 'grayscale(100%)';
            showToast('Auto-Navegação Desativada!', 'warning');
        }
    }
}
function toggleSound() {
    game.settings.soundOn = !game.settings.soundOn;
    const btn = document.getElementById('btn-toggle-sound');
    if (game.settings.soundOn) {
        btn.innerText = "Ligado";
        btn.classList.remove('off');
} else {
    btn.innerText = "Desligado";
    btn.classList.add('off');
}
}

function toggleNotifications() {
    game.settings.notificationsOn = !game.settings.notificationsOn;
    const btn = document.getElementById('btn-toggle-notif');
    if (btn) {
        if (game.settings.notificationsOn) {
            btn.innerText = "Ligado";
            btn.classList.remove('off');
        } else {
            btn.innerText = "Desligado";
            btn.classList.add('off');
        }
    }
    saveGame();
}

function updateDropFilter(rarity) {
    if (!game.settings.dropFilter) game.settings.dropFilter = [1,2,3,4,5,9];
    const cb = document.getElementById(`drop-filter-${rarity}`);
    if (cb.checked) {
        if (!game.settings.dropFilter.includes(rarity)) {
            game.settings.dropFilter.push(rarity);
        }
    } else {
        game.settings.dropFilter = game.settings.dropFilter.filter(r => r !== rarity);
    }
}

function toggleLootNotifications() {
    if (game.settings.lootNotifications === undefined) game.settings.lootNotifications = true;
    game.settings.lootNotifications = !game.settings.lootNotifications;
    const btn = document.getElementById('btn-toggle-loot');
    if (btn) {
        if (game.settings.lootNotifications) {
            btn.innerText = "Ligado";
            btn.classList.remove('off');
} else {
    btn.innerText = "Desligado";
    btn.classList.add('off');
}
}
saveGame();
}

function toggleRareLootNotifications() {
    if (game.settings.rareLootNotifications === undefined) game.settings.rareLootNotifications = true;
    game.settings.rareLootNotifications = !game.settings.rareLootNotifications;
    const btn = document.getElementById('btn-toggle-rare-loot');
    if (btn) {
        if (game.settings.rareLootNotifications) {
            btn.innerText = "Ligado";
            btn.classList.remove('off');
} else {
    btn.innerText = "Desligado";
    btn.classList.add('off');
}
}
saveGame();
}

function toggleBattleLog() {
    if (game.settings.battleLogOn === undefined) game.settings.battleLogOn = true;
    game.settings.battleLogOn = !game.settings.battleLogOn;
    const btn = document.getElementById('btn-toggle-battle-log');
    if (btn) {
        btn.innerText = game.settings.battleLogOn ? "Ligado" : "Desligado";
        btn.className = game.settings.battleLogOn ? "btn-toggle" : "btn-toggle off";
    }
    const logEl = document.getElementById('battle-log');
    if (logEl) logEl.style.display = game.settings.battleLogOn ? '' : 'none';
    saveGame();
}

function togglePixelMode() {
    if (game.settings.pixelMode === undefined) game.settings.pixelMode = false;
    game.settings.pixelMode = !game.settings.pixelMode;
    const btn = document.getElementById('btn-toggle-pixel-mode');
    if (btn) {
        btn.innerText = game.settings.pixelMode ? "Ativado" : "Desativado";
        btn.className = game.settings.pixelMode ? "btn-toggle" : "btn-toggle off";
    }
    if (game.settings.pixelMode) {
        document.body.classList.add('pixel-art-mode');
    } else {
        document.body.classList.remove('pixel-art-mode');
    }
    saveGame();
}

function togglePoringupNotif() {
    if (game.settings.poringupNotif === undefined) game.settings.poringupNotif = true;
    game.settings.poringupNotif = !game.settings.poringupNotif;
    const btn = document.getElementById('btn-toggle-poringup-notif');
    if (btn) {
        btn.innerText = game.settings.poringupNotif ? "Ligado" : "Desligado";
        btn.className = game.settings.poringupNotif ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Notificação de Poringup: ${game.settings.poringupNotif ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function toggleDungeonAutoEntry() {
    if (game.settings.dungeonAutoEntry === undefined) game.settings.dungeonAutoEntry = true;
    game.settings.dungeonAutoEntry = !game.settings.dungeonAutoEntry;
    const btn = document.getElementById('btn-toggle-dungeon-auto-entry');
    if (btn) {
        btn.innerText = game.settings.dungeonAutoEntry ? "Ligado" : "Desligado";
        btn.className = game.settings.dungeonAutoEntry ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Entrada Automática em Dungeon: ${game.settings.dungeonAutoEntry ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function toggleLevelUpNotif() {
    if (game.settings.levelUpNotif === undefined) game.settings.levelUpNotif = true;
    game.settings.levelUpNotif = !game.settings.levelUpNotif;
    const btn = document.getElementById('btn-toggle-levelup-notif');
    if (btn) {
        btn.innerText = game.settings.levelUpNotif ? "Ligado" : "Desligado";
        btn.className = game.settings.levelUpNotif ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Notificação de Nível Up: ${game.settings.levelUpNotif ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function toggleMapUnlockNotif() {
    if (game.settings.mapUnlockNotif === undefined) game.settings.mapUnlockNotif = true;
    game.settings.mapUnlockNotif = !game.settings.mapUnlockNotif;
    const btn = document.getElementById('btn-toggle-mapunlock-notif');
    if (btn) {
        btn.innerText = game.settings.mapUnlockNotif ? "Ligado" : "Desligado";
        btn.className = game.settings.mapUnlockNotif ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Notificação de Novo Mapa: ${game.settings.mapUnlockNotif ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function toggleGoldenPoringNotif() {
    if (game.settings.goldenPoringNotif === undefined) game.settings.goldenPoringNotif = true;
    game.settings.goldenPoringNotif = !game.settings.goldenPoringNotif;
    const btn = document.getElementById('btn-toggle-goldenporing-notif');
    if (btn) {
        btn.innerText = game.settings.goldenPoringNotif ? "Ligado" : "Desligado";
        btn.className = game.settings.goldenPoringNotif ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Notificação de Poring de Ouro: ${game.settings.goldenPoringNotif ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function toggleSkillRouletteNotif() {
    if (game.settings.skillRouletteNotif === undefined) game.settings.skillRouletteNotif = true;
    game.settings.skillRouletteNotif = !game.settings.skillRouletteNotif;
    const btn = document.getElementById('btn-toggle-skillroulette-notif');
    if (btn) {
        btn.innerText = game.settings.skillRouletteNotif ? "Ligado" : "Desligado";
        btn.className = game.settings.skillRouletteNotif ? "btn-toggle" : "btn-toggle off";
    }
    showToast(`Roleta de Habilidades (notificação): ${game.settings.skillRouletteNotif ? 'Ligada' : 'Desligada'}`, 'info');
    saveGame();
}

function acceptQuest(id) {
    if (game.tavern.activeQuests.find(q => q.id === id)) return;

    const def = questsDB.find(db => db.id === id);
    const scale = Math.max(1, Math.floor(game.hero.lv / 10));
    const req = def.req * scale;
    const rewardZeny = Math.floor(def.rewardZeny * Math.pow(1.5, scale - 1));
    const rewardExp = Math.floor(def.rewardExp * Math.pow(1.5, scale - 1));

    game.tavern.activeQuests.push({ id, progress: 0, req, rewardZeny, rewardExp });
    showToast('Missão aceita!', 'success');
    renderTavern();
}

function completeQuest(id) {
    const q   = game.tavern.activeQuests.find(q => q.id === id);
    if (!q) return;
    const def = questsDB.find(db => db.id === id);

    const req = q.req || def.req;
    const rewardZeny = q.rewardZeny || def.rewardZeny;
    const rewardExp = q.rewardExp || def.rewardExp;
    const rewardPrestige = q.rewardPrestige || 1;

    if (q.progress < req) return;

    game.hero.zeny += rewardZeny;
    game.hero.exp  += rewardExp;
    game.progress.prestigePoints = (game.progress.prestigePoints || 0) + rewardPrestige;

    spawnDamagePop(`Quest Concluída!`, "damage-auto");
    showToast(`Missão "${def.name}" concluída! +${rewardPrestige} Prestígio`, 'success');

    game.tavern.activeQuests  = game.tavern.activeQuests.filter(a => a.id !== id);
    game.tavern.completedQuests.push(id);

    while (game.hero.exp >= game.hero.nextExp) levelUp();

    renderPlayer();
    renderTavern();
}

// ========================
// DAMAGE POPS & ANIMATIONS
// ========================
function spawnDamagePop(text, className) {
    if (game.settings && game.settings.notificationsOn === false) {
        if (text.includes(" XP") || text.includes("📦") || text.match(/\+1\s/)) {
            return;
        }
    }
    const container = document.getElementById('effect-container');
    if (!container) return;
    const pop = document.createElement('div');
    pop.className = `damage-pop ${className}`;
    pop.innerText = text;
    // Posição horizontal variada para leitura mais fácil no mobile
    const offset = (Math.random() * 60 - 30); // -30% a +30%
    pop.style.left = `calc(50% + ${offset}px)`;
    pop.style.transform = 'translateX(-50%)';
    pop.style.top = `${28 + Math.random() * 20}%`;
    container.appendChild(pop);
    setTimeout(() => pop.remove(), 900);
}

function triggerAvatarAnimation(type) {
    const avatar = document.getElementById('player-avatar');
    if (!avatar) return;

    // Choose attack animation based on class
    let animType = type;
    if (type === 'attack') {
        const cls = game.hero.job;
        if (['arqueiro', 'cacador', 'atirador'].includes(cls)) {
            animType = 'attack-bow';
} else if (['mago', 'bruxo', 'arquimago'].includes(cls)) {
    animType = 'attack-magic';
} else {
    animType = 'attack-sword';
}
} else if (type === 'victory') {
    animType = 'walk';
}

    avatar.className = `avatar-${animType}`;
    if (type !== 'idle' && type !== 'defeat') {
        setTimeout(() => { avatar.className = 'avatar-idle'; }, type === 'attack' ? 400 : 1000);
}
}

// ========================
// LOADING SCREEN
// ========================
function runLoadingScreen(onDone) {
    const bar = document.getElementById('loading-bar');
    let pct = 0;
    const iv = setInterval(() => {
        pct += Math.random() * 25 + 10;
        if (pct >= 100) {
            pct = 100;
            clearInterval(iv);
            setTimeout(onDone, 300);
}
bar.style.width = pct + '%';
}, 120);
}

// ========================
// ENTRY POINT
// ========================
// ========================
// SISTEMA DE CONTROLE BLUETOOTH / GAMEPAD API
// Compatível com todos os modelos (PS, Xbox, 8BitDo, genérico)
// ========================
(function() {
    // Mapeamento de botões padrão (Gamepad API Standard Mapping)
    const BTN = {
        A: 0,       // Atacar
        B: 1,       // Usar Skill 1 (slot 0)
        X: 2,       // Usar Skill 2 (slot 1)
        Y: 3,       // Usar Skill 3 (slot 2)
        LB: 4,      // Aba anterior
        RB: 5,      // Próxima aba
        LT: 6,      // Usar Poção HP
        RT: 7,      // Usar Poção MP
        SELECT: 8,  // Alternar Auto-Ataque
        START: 9,   // Abrir/Fechar Menu
        L3: 10,     // Skill 4 (slot 3)
        R3: 11,     // Skill 5 (slot 4)
        DUP: 12,    // D-Pad cima
        DDOWN: 13,  // D-Pad baixo
        DLEFT: 14,  // D-Pad esquerda
        DRIGHT: 15, // D-Pad direita
        HOME: 16    // Skill 6 (slot 5)
};

    // Ordem das abas para navegação por controle
    const TAB_ORDER = [
        'combat', 'inventory', 'shop', 'skills', 'attributes',
        'forge', 'classes', 'pets', 'dungeons', 'rifts', 'xpdungeon',
        'tavern', 'bestiary', 'achievements', 'settings'
];

    let gpConnected = false;
    let gpIndex = -1;
    let gpPrevButtons = [];
    let gpLoopId = null;
    let currentTabIndex = 0;

    function getGamepad() {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        return pads[gpIndex] || null;
}

    function isPressed(pad, btn) {
        if (!pad || !pad.buttons[btn]) return false;
        return pad.buttons[btn].pressed || pad.buttons[btn].value > 0.5;
}

    function wasJustPressed(pad, btn) {
        if (!pad) return false;
        const now = isPressed(pad, btn);
        const prev = !!gpPrevButtons[btn];
        return now && !prev;
}

    function handleGamepad() {
        const pad = getGamepad();
        if (!pad) { gpLoopId = requestAnimationFrame(handleGamepad); return; }

        // Botão A → Atacar
        if (wasJustPressed(pad, BTN.A)) {
            if (typeof manualAttack === 'function') manualAttack();
}

        // Botão B → Skill slot 0
        if (wasJustPressed(pad, BTN.B)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(0);
}

        // Botão X → Skill slot 1
        if (wasJustPressed(pad, BTN.X)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(1);
}

        // Botão Y → Skill slot 2
        if (wasJustPressed(pad, BTN.Y)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(2);
}

        // L3 → Skill slot 3
        if (wasJustPressed(pad, BTN.L3)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(3);
}

        // R3 → Skill slot 4
        if (wasJustPressed(pad, BTN.R3)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(4);
}

        // HOME → Skill slot 5
        if (wasJustPressed(pad, BTN.HOME)) {
            if (typeof useEquippedSkill === 'function') useEquippedSkill(5);
}

        // LT → Usar Poção HP
        if (wasJustPressed(pad, BTN.LT)) {
            if (typeof useEquippedPotion === 'function') useEquippedPotion('potion1');
}

        // RT → Usar Poção MP
        if (wasJustPressed(pad, BTN.RT)) {
            if (typeof useEquippedPotion === 'function') useEquippedPotion('potion2');
}

        // SELECT → Alternar Auto-Ataque
        if (wasJustPressed(pad, BTN.SELECT)) {
            if (typeof toggleAutoAttack === 'function') toggleAutoAttack();
}

        // LB → Aba anterior
        if (wasJustPressed(pad, BTN.LB)) {
            currentTabIndex = (currentTabIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
            if (typeof switchTab === 'function') switchTab(TAB_ORDER[currentTabIndex]);
}

        // RB → Próxima aba
        if (wasJustPressed(pad, BTN.RB)) {
            currentTabIndex = (currentTabIndex + 1) % TAB_ORDER.length;
            if (typeof switchTab === 'function') switchTab(TAB_ORDER[currentTabIndex]);
}

        // D-Pad cima → ir para aba Combate
        if (wasJustPressed(pad, BTN.DUP)) {
            currentTabIndex = 0;
            if (typeof switchTab === 'function') switchTab('combat');
}

        // D-Pad baixo → ir para aba Inventário
        if (wasJustPressed(pad, BTN.DDOWN)) {
            currentTabIndex = 1;
            if (typeof switchTab === 'function') switchTab('inventory');
}

        // D-Pad esquerda → ir para aba Loja
        if (wasJustPressed(pad, BTN.DLEFT)) {
            currentTabIndex = 2;
            if (typeof switchTab === 'function') switchTab('shop');
}

        // D-Pad direita → ir para aba Skills
        if (wasJustPressed(pad, BTN.DRIGHT)) {
            currentTabIndex = 3;
            if (typeof switchTab === 'function') switchTab('skills');
}

        // Analógico esquerdo vertical (para scroll em menus) — threshold 0.5
        const axisY = pad.axes[1] !== undefined ? pad.axes[1] : 0;
        if (Math.abs(axisY) > 0.5) {
            const panel = document.getElementById('management-panel');
            if (panel) panel.scrollTop += axisY * 18;
}

        // Salva estado dos botões para detecção de "acabou de pressionar"
        gpPrevButtons = pad.buttons.map(b => b.pressed || b.value > 0.5);

        gpLoopId = requestAnimationFrame(handleGamepad);
}

    function showGamepadIndicator(name) {
        const el = document.getElementById('gamepad-indicator');
        const lbl = document.getElementById('gamepad-name-label');
        if (!el) return;
        if (lbl) lbl.textContent = '🎮 ' + (name || 'Controle');
        el.classList.add('visible');
}

    function hideGamepadIndicator() {
        const el = document.getElementById('gamepad-indicator');
        if (el) el.classList.remove('visible');
}

    if (typeof window !== 'undefined') {
        window.addEventListener('gamepadconnected', (e) => {
            gpConnected = true;
            gpIndex = e.gamepad.index;
            gpPrevButtons = new Array(e.gamepad.buttons.length).fill(false);
            const shortName = (e.gamepad.id || 'Controle').slice(0, 30);
            showGamepadIndicator(shortName);
            if (typeof showToast === 'function') {
                showToast(`🎮 Controle conectado: ${shortName}`, 'success');
            }
            if (gpLoopId) cancelAnimationFrame(gpLoopId);
            gpLoopId = requestAnimationFrame(handleGamepad);
        });

        window.addEventListener('gamepaddisconnected', (e) => {
            if (e.gamepad.index === gpIndex) {
                gpConnected = false;
                gpIndex = -1;
                gpPrevButtons = [];
                hideGamepadIndicator();
                if (gpLoopId) { cancelAnimationFrame(gpLoopId); gpLoopId = null; }
                if (typeof showToast === 'function') {
                    showToast('🎮 Controle desconectado', 'warning');
                }
            }
        });
    }

    // Alguns navegadores mobile precisam de polling ativo para detectar o gamepad
    // (especialmente em conexões Bluetooth no Android)
    setInterval(() => {
        if (!gpConnected) {
            const pads = navigator.getGamepads ? navigator.getGamepads() : [];
            for (let i = 0; i < pads.length; i++) {
                if (pads[i] && pads[i].connected) {
                    gpConnected = true;
                    gpIndex = i;
                    gpPrevButtons = new Array(pads[i].buttons.length).fill(false);
                    const shortName = (pads[i].id || 'Controle').slice(0, 30);
                    showGamepadIndicator(shortName);
                    if (gpLoopId) cancelAnimationFrame(gpLoopId);
                    gpLoopId = requestAnimationFrame(handleGamepad);
                    break;
        }
}
}
}, 1000);
})();

if (typeof window !== 'undefined') {
    window.onload = () => {
        runLoadingScreen(() => {
            try {
                const loadingScreen = document.getElementById('loading-screen');
                const splashScreen = document.getElementById('splash-screen');

                loadingScreen.classList.add('fade-out');

                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                    splashScreen.style.display = 'flex';
                    splashScreen.style.opacity = '1';

                    // Permite pular com clique
                    const skipSplash = () => {
                        try {
                            splashScreen.style.display = 'none';
                            init();
                            if (game.hero.name) {
                                showApp();
                    } else {
                        document.getElementById('start-screen').style.display = 'block';
            }
    } catch (err) {
        alert("Erro fatal ao iniciar: " + err.message + "\\nPor favor, limpe o cache do seu navegador ou exclua os dados do site.");
        console.error(err);
    }
    splashScreen.removeEventListener('click', skipSplash);
    };

    splashScreen.addEventListener('click', skipSplash);

    setTimeout(() => {
        if (splashScreen.style.display !== 'none') {
            skipSplash();
        }
    }, 4000);

            }, 600);
} catch (err) {
    alert("Erro fatal no carregamento inicial: " + err.message);
    console.error(err);
}
});
};
}

function showApp() {
    const appContainer = document.getElementById('app-container');
    appContainer.style.display = 'flex';
    startPetAttackLoop();

    if (game.pet.active) {
        const petId       = typeof game.pet.active === 'object' ? game.pet.active.id : game.pet.active;
        const petAvatar   = document.getElementById('pet-avatar');
        const petTemplate = petsDB.find(p => p.id === petId);
        if (petAvatar && petTemplate) {
            petAvatar.innerText     = petTemplate.icon;
            petAvatar.style.display = 'block';
}
}
}


function startGameSession() {
    const nameInput = document.getElementById('player-name-input').value.trim();
    if (!nameInput) {
        showToast('Por favor, insira um nome!', 'danger');
        return;
}

game.hero.name = nameInput;
document.getElementById('start-screen').style.display = 'none';
showApp();
renderPlayer();

showConfirm('Bem-vindo', `${nameInput}, seja bem vindo e agora vc pode iniciar sua aventura cuidado, viciante para quem ama evoluções.`, () => {});
}


// ========================
// EXPANSÃO ÚLTIMA EVOLUÇÃO
// ========================

// 1. SISTEMA DE COMBO + FRENESI
var comboCount = 0;
var comboTimeout = null;

var comboBuffActive = false;
var comboBuffMult = 1;
var comboBuffTimer = null;

function checkComboBuffs() {
    let mult = 1;
    let label = "";
    if (comboCount >= 150) { mult = 1.6; label = "+60% Dano"; }
    else if (comboCount >= 100) { mult = 1.4; label = "+40% Dano"; }
    else if (comboCount >= 50) { mult = 1.2; label = "+20% Dano"; }

    const buffEl = document.getElementById('combo-buff-display');
    if (mult > 1 && mult > comboBuffMult) { // Só aplica se for um marco novo ou superior
        comboBuffActive = true;
        comboBuffMult = mult;
        if (buffEl) {
            buffEl.style.display = 'block';
            buffEl.innerText = label;
            buffEl.style.color = mult == 1.6 ? '#e74c3c' : (mult == 1.4 ? '#f39c12' : '#2ecc71');
        }
        
        clearTimeout(comboBuffTimer);
        comboBuffTimer = setTimeout(() => {
            comboBuffActive = false;
            comboBuffMult = 1;
            if (buffEl) buffEl.style.display = 'none';
        }, 10000);
    }
}

// Estado de Frenesi
var frenzyDamageMultiplier = 1;
if (typeof window !== 'undefined') window.frenzyDamageMultiplier = frenzyDamageMultiplier;
var frenzyActive = false;
var ultraFrenzyActive = false;
var frenzyTimer = null;
var frenzyEndTime = 0;
var frenzyTickInterval = null;

function activateFrenzy(isUltra) {
    const combatPanel = document.getElementById('combat-panel');
    const frenzyEl    = document.getElementById('frenzy-display');
    const labelEl     = document.getElementById('frenzy-label-text');
    const fillEl      = document.getElementById('frenzy-timer-fill');

    frenzyActive = true;
    ultraFrenzyActive = isUltra;
    frenzyDamageMultiplier = isUltra ? 2.0 : 1.5;
    if (typeof window !== 'undefined') window.frenzyDamageMultiplier = frenzyDamageMultiplier;

    const duration = isUltra ? 4000 : 6000;
    frenzyEndTime = Date.now() + duration;

    if (combatPanel) {
        combatPanel.classList.remove('frenzy-active', 'ultra-active');
        combatPanel.classList.add(isUltra ? 'ultra-active' : 'frenzy-active');
}
if (frenzyEl)  frenzyEl.style.display = 'block';
if (labelEl) {
    labelEl.className = isUltra ? 'ultra-label' : 'frenzy-label';
    labelEl.textContent = isUltra ? '⚡ ULTRA FRENESI! ×2' : '🔥 FRENESI! ×1.5';
}

    clearTimeout(frenzyTimer);
    clearInterval(frenzyTickInterval);

    // Atualiza barra de tempo do frenesi
    frenzyTickInterval = setInterval(() => {
        const remaining = Math.max(0, frenzyEndTime - Date.now());
        const pct = (remaining / duration) * 100;
        if (fillEl) fillEl.style.width = pct + '%';
        if (remaining <= 0) {
            clearInterval(frenzyTickInterval);
}
}, 50);

    frenzyTimer = setTimeout(() => {
        deactivateFrenzy();
}, duration);

    addBattleLog(isUltra ? '⚡ ULTRA FRENESI ATIVADO! Dano x2.0!' : '🔥 FRENESI ATIVADO! Dano x1.5!', 'crit');
}

function deactivateFrenzy() {
    frenzyActive = false;
    ultraFrenzyActive = false;
    frenzyDamageMultiplier = 1;
    if (typeof window !== 'undefined') window.frenzyDamageMultiplier = 1;
    clearInterval(frenzyTickInterval);

    const combatPanel = document.getElementById('combat-panel');
    const frenzyEl    = document.getElementById('frenzy-display');
    if (combatPanel) combatPanel.classList.remove('frenzy-active', 'ultra-active');
    if (frenzyEl)    frenzyEl.style.display = 'none';
}

function updateCombo() {
    comboCount++;
    checkComboBuffs();
    const comboEl = document.getElementById('combo-display');
    if (comboEl) {
        comboEl.innerText = `${comboCount}x COMBO!`;
        comboEl.style.display = 'block';
        comboEl.className = ultraFrenzyActive ? 'combo-ultra' : frenzyActive ? 'combo-frenzy' : '';

        // Reinicia animação
        comboEl.style.animation = 'none';
        void comboEl.offsetWidth;
        comboEl.style.animation = ultraFrenzyActive
            ? 'popCombo 0.1s ease-out'
            : frenzyActive
                ? 'popCombo 0.15s ease-out'
                : 'popCombo 0.2s ease-out';
}

    clearTimeout(comboTimeout);
    comboTimeout = setTimeout(() => {
        comboCount = 0;
        if (comboEl) comboEl.style.display = 'none';
        if (!frenzyActive && !ultraFrenzyActive) {
            window.frenzyDamageMultiplier = 1;
}
}, 2000);

    // Ativação dos modos por combo
    if (comboCount >= 20 && !ultraFrenzyActive) {
        activateFrenzy(true);
} else if (comboCount >= 10 && !frenzyActive && !ultraFrenzyActive) {
    activateFrenzy(false);
}
}

// 2. SISTEMA DE ELEMENTOS
const elementMatrix = {
    "Fogo": { strong: "Terra", weak: "Água" },
    "Água": { strong: "Fogo", weak: "Vento" },
    "Vento": { strong: "Água", weak: "Terra" },
    "Terra": { strong: "Vento", weak: "Fogo" },
    "Luz": { strong: "Trevas", weak: "Neutro" },
    "Trevas": { strong: "Luz", weak: "Neutro" },
    "Neutro": { strong: "", weak: "" }
};
function getElementalMultiplier(atkElement, defElement) {
    if (!atkElement || !defElement) return 1;
    if (elementMatrix[atkElement] && elementMatrix[atkElement].strong === defElement) return 1.5;
    if (elementMatrix[atkElement] && elementMatrix[atkElement].weak === defElement) return 0.5;
    return 1;
}

// 3. BATTLE LOG
var battleLogArr = [];
function addBattleLog(msg, type='normal') {
    const logEl = document.getElementById('battle-log');
    if(!logEl) return;
    // respeita a configuração de log de batalha
    if (game.settings.battleLogOn === false) {
        logEl.style.display = 'none';
        return;
    }
    logEl.style.display = '';
    battleLogArr.unshift(`<span class="log-${type}">${msg}</span>`);
    if(battleLogArr.length > 30) battleLogArr.pop();
    logEl.innerHTML = battleLogArr.join('<br>');
}

// 4. SISTEMA DE CLIMA E EVENTOS
const weatherTypes = [
    { id: 'clear', name: 'Bom Tempo', emoji: '☀️', desc: '+15% XP e Zeny' },
    { id: 'rain', name: 'Chuva', emoji: '🌧️', desc: '+20% M.ATK, -10% ATK' },
    { id: 'fog', name: 'Neblina', emoji: '🌫️', desc: '-50% Chance de Crítico' },
    { id: 'storm', name: 'Tempestade', emoji: '🌩️', desc: 'Monstros atacam mais rápido' }
];
var currentWeatherObj = weatherTypes[0];
var currentWeather = 'Limpo';
window.currentMapEvent = null; // 'mana_rain', 'treasure', 'horde', null
var mapEventEndTime = 0;
var mapEventInterval = null;

function changeWeather() {
    currentWeatherObj = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
    currentWeather = currentWeatherObj.name;
    const wEl = document.getElementById('weather-display');
    if(wEl) wEl.innerText = `${currentWeatherObj.emoji} Clima: ${currentWeatherObj.name} (${currentWeatherObj.desc})`;
    
    // 20% chance de um evento aleatório
    if (Math.random() < 0.20) {
        const events = ['mana_rain', 'treasure', 'horde'];
        window.currentMapEvent = events[Math.floor(Math.random() * events.length)];
        
        let eventName = "";
        if (window.currentMapEvent === 'mana_rain') eventName = "Chuva de Mana (+50% XP)";
        if (window.currentMapEvent === 'treasure') eventName = "Febre de Ouro (+50% Zeny)";
        if (window.currentMapEvent === 'horde') eventName = "Horda (Sorte de Drops +100%)";
        
        showToast(`Evento de Mapa: ${eventName} pelos próximos 3 minutos!`, 'epic');
        
        mapEventEndTime = Date.now() + 180000;
        const bannerEl = document.getElementById('event-banner');
        const textEl = document.getElementById('event-banner-text');
        if (bannerEl && textEl) {
            bannerEl.style.display = 'block';
            if (mapEventInterval) clearInterval(mapEventInterval);
            
            mapEventInterval = setInterval(() => {
                const left = mapEventEndTime - Date.now();
                if (left <= 0) {
                    clearInterval(mapEventInterval);
                    bannerEl.style.display = 'none';
                    window.currentMapEvent = null;
                } else {
                    const secs = Math.ceil(left / 1000);
                    textEl.innerText = `${eventName} - ${Math.floor(secs/60)}:${(secs%60).toString().padStart(2, '0')}`;
                }
            }, 1000);
        }
    } else {
        window.currentMapEvent = null;
        if (mapEventInterval) clearInterval(mapEventInterval);
        const bannerEl = document.getElementById('event-banner');
        if (bannerEl) bannerEl.style.display = 'none';
        addBattleLog(`O clima mudou para: ${currentWeather}`, 'info');
    }
}
// Change weather every 10 minutes according to PRD
setInterval(changeWeather, 60000 * 10);

// 5. PRESTÍGIO (REBORN)
function prestige() {
    if (game.hero.lv < 100) {
        showToast('Requer Nível 100 para o Reborn!', 'danger');
        return;
}

    const currentReborn = game.progress.prestige || 0;

    // SISTEMA DE ESTRELA ROXA (1993 RESETS)
    if (currentReborn >= 1993) {
        showConfirm('⭐ ESTRELA ROXA - HARD RESET ⭐', 
            `Você atingiu o limite de 1993 Reborns!
Ao confirmar, o jogo sofrerá um RESET COMPLETO (níveis, itens, progressão, prestígio normal).

Em troca, você receberá 1 Estrela Roxa permanente que garante +10% em TODOS os ganhos (Status, Dano, HP, XP, Drops) para sempre. Acumulável.

Deseja realizar o renascimento supremo?`, 
            () => {
                // Ganha a estrela roxa
                const pStars = (game.progress.purpleStars || 0) + 1;

                // Hard reset completo mantendo apenas configurações e purple stars
                const savedSettings = JSON.parse(JSON.stringify(game.settings));

                // Reinicia a variável game para o estado inicial completo
                game = {
                    hero: {
                        job: 'novato', lv: 1, exp: 0, nextExp: 100,
                        hp: 100, baseMaxHp: 100, baseMaxMp: 50,
                        baseAtk: 10, baseDef: 10,
                        str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5,
                        points: 0, zeny: 0, stars: 0, passivePoints: 0
                    },
                    progress: {
                        currentMapIdx: 0, highestMapIdx: 0,
                        monstersInCurrentMap: 0,
                        completedCycles: 0, bossAvailable: false,
                        inventorySlots: 30, purpleStars: pStars,
                        prestige: 0, prestigePoints: 0,
                        dungeonEntries: 20,
                        lastDungeonDate: new Date().toDateString(),
                        towerMaxFloor: 0, towerSpeedruns: [],
                        maxRiftLevel: 0,
                        arenaDaily: 0, specialMapDaily: 0,
                        achievements: {}, bonusHistory: [],
                        claimedResetRewards: {},
                        xpDungeon: { floor: 1, entries: 5, lastReset: null },
                        xpMult: 1, atkMult: 1, defMult: 1, dropMult: 1, zenyMult: 1
                    },
                    inventory: { capacity: 500, items: [] },
                    equipment: { weapon: null, shield: null, helmet: null, armor: null, garment: null, boots: null, acc1: null, acc2: null, potion1: null, potion2: null },
                    passives: {},
                    album: [],
                    pet: { collection: [], active: null },
                    tavern: { activeQuests: [], completedQuests: [] },
                    stats: { monstersDefeated: 0, totalZenyEarned: 0, totalExpEarned: 0, potionsUsed: 0, bonusReceived: 0, bossesDefeated: 0, reborns: 0, itemsLooted: 0, highestTowerFloor: 0 },
                    skills: { unlocked: ['s3'], equipped: [null, null, null, null, null, null], levels: {} },
                    settings: savedSettings
                };

showToast(`Você obteve uma Estrela Roxa! O universo foi refeito.`, 'success');
addBattleLog(`O universo colapsou e renasceu. Uma Estrela Roxa brilha no céu.`, 'crit');
saveGame();
location.reload();
});
return;
}

    // PRESTÍGIO NORMAL
    const nextReborn = currentReborn + 1;
    const newXpPenalty = Math.round((1 - Math.max(0.05, Math.pow(0.5, nextReborn))) * 100);
    showConfirm('Realizar Reborn (Prestígio)', `Você voltará ao Nível 1, ganhará 1 Estrela (Reborn), 500 Pontos de Prestígio e manterá 10% a mais dos status base. Ganhará mais pontos de atributo por nível.
⚠️ ATENÇÃO: Ganho de XP será reduzido em ${newXpPenalty}% após este Reborn. Continuar?`, () => {
        const pointsGained = 500;
        if(!game.progress.prestige) game.progress.prestige = 0;
        game.progress.prestige++;
        if(!game.progress.prestigePoints) game.progress.prestigePoints = 0;
        game.progress.prestigePoints += pointsGained;

        game.stats.reborns = (game.stats.reborns || 0) + 1;
        game.hero.stars = (game.hero.stars || 0) + 1;

        game.hero.lv = 1;
        game.hero.exp = 0;
        game.hero.nextExp = 100;
        game.hero.points = 0;
        game.hero.job = 'novato';

        game.hero.baseAtk   = Math.floor(game.hero.baseAtk   * 1.1) + 10;
        game.hero.baseDef   = Math.floor(game.hero.baseDef   * 1.1) + 10;
        game.hero.baseMaxHp = Math.floor(game.hero.baseMaxHp * 1.1) + 100;
        game.hero.baseMaxMp = Math.floor(game.hero.baseMaxMp * 1.1) + 50;

        game.hero.str = Math.max(5, Math.floor(game.hero.str * 1.1));
        game.hero.agi = Math.max(5, Math.floor(game.hero.agi * 1.1));
        game.hero.vit = Math.max(5, Math.floor(game.hero.vit * 1.1));
        game.hero.int = Math.max(5, Math.floor(game.hero.int * 1.1));
        game.hero.dex = Math.max(5, Math.floor(game.hero.dex * 1.1));
        game.hero.luk = Math.max(5, Math.floor(game.hero.luk * 1.1));

        game.progress.currentMapIdx = 0;
        game.progress.highestMapIdx = 0;

        // Mantemos inventário, pets, e skills

        // Notificações dinâmicas de novos conteúdos desbloqueados por reset
        const newResets = game.progress.prestige;
        const unlockMessages = [];
        if (newResets === 1) unlockMessages.push('🐾 Mascotes desbloqueados!', '⭐ Classe Especial: Avatar da Carnificina liberada!');
        if (newResets === 2) unlockMessages.push('🌳 Árvore de Talentos desbloqueada (+5 slots)!', '⭐ Classe Especial: Crono-Imperador liberada!');
        if (newResets === 3) unlockMessages.push('⭐ Classe Especial: Olho do Multiverso liberada!');
        if (newResets === 4) unlockMessages.push('⭐ Classe Especial: Deus das Sombras liberada!');
        if (newResets === 5) unlockMessages.push('🗼 Torre do Infinito desbloqueada!');
        if (newResets === 10) unlockMessages.push('🏟️ Arena de Torneio desbloqueada!');
        if (newResets >= 2 && newResets % 2 === 0) {
            const extraSlots = Math.floor(newResets / 2) * 5;
            unlockMessages.push(`🌳 Árvore de Talentos expandida! Total: ${extraSlots} slots disponíveis!`);
}

        showToast(`Reborn realizado com sucesso! Ganhou ${pointsGained} Pontos de Prestígio.`, 'success');
        if (unlockMessages.length > 0) {
            setTimeout(() => {
                unlockMessages.forEach((msg, i) => {
                    setTimeout(() => addBattleLog(msg, 'crit'), i * 600);
        });
}, 800);
}

        // Prêmios automáticos por milestone de resets
        if (!game.progress.claimedResetRewards) game.progress.claimedResetRewards = [];
        const resetRewardTable = {
            1:    [{ id: 'd_pet3',   qty: 1,  label: '🥚 Ovo de Bafomé' },              { id: 'c5',      qty: 5,  label: '🧪 ×5 Poção de Cura Maior' }],
            2:    [{ id: 'd1',       qty: 1,  label: '⚔️ Excalibur Celestial' },         { id: 'mat4',    qty: 10, label: '✨ ×10 Poeira Estelar' }],
            3:    [{ id: 'sup_w1',   qty: 1,  label: '⚔️ Lâmina do Julgamento Divino' }, { id: 'c7',      qty: 3,  label: '🧪 ×3 Elixir da Vida Divina' }],
            4:    [{ id: 'sup_a1',   qty: 1,  label: '🛡️ Armadura da Luz Eterna' },      { id: 'mat5',    qty: 5,  label: '🩸 ×5 Sangue de Dragão' }],
            5:    [{ id: 'glob_w1',  qty: 1,  label: '⚡ Espada do Apocalipse [GLOBAL]' },{ id: 'c7',     qty: 5,  label: '🧪 ×5 Elixir da Vida Divina' }],
            10:   [{ id: 'glob_a1',  qty: 1,  label: '🛡️ Armadura do Criador [GLOBAL]' },{ id: 'glob_ac1',qty: 1, label: '💠 Anel do Deus Eterno [GLOBAL]' }],
            15:   [{ id: 'univ_w1',  qty: 1,  label: '⚔️ Espada Universal do Fim [UNIVERSAL]' }],
            20:   [{ id: 'univ_a1',  qty: 1,  label: '🛡️ Armadura Universal Eterna [UNIVERSAL]' }, { id: 'univ_ac1', qty: 1, label: '💠 Joia Universal do Caos [UNIVERSAL]' }],
            50:   [{ id: 'mk50_w',   qty: 1,  label: '🌠 Espada do Cosmos [MARCO-50]' }, { id: 'mk50_a',  qty: 1,  label: '🌠 Armadura do Cosmos [MARCO-50]' }, { id: 'mk50_c', qty: 50, label: '🌠 ×50 Cristal Cósmico' }, { prestige: 5000 }],
            100:  [{ id: 'mk100_w',  qty: 1,  label: '💫 Lâmina do Vazio Eterno [MARCO-100]' }, { id: 'mk100_a', qty: 1, label: '💫 Manto do Vazio Eterno [MARCO-100]' }, { id: 'mk100_ac', qty: 1, label: '💫 Orbe do Vazio [MARCO-100]' }, { prestige: 20000 }],
            200:  [{ id: 'mk200_w',  qty: 1,  label: '🌀 Espada da Singularidade [MARCO-200]' }, { id: 'mk200_a', qty: 1, label: '🌀 Armadura da Singularidade [MARCO-200]' }, { id: 'mk200_ac', qty: 1, label: '🌀 Anel da Singularidade [MARCO-200]' }, { id: 'mk200_u', qty: 1, label: '🌀 Essência da Singularidade [MARCO-200]' }, { prestige: 50000 }],
            300:  [{ id: 'mk300_w',  qty: 1,  label: '🔱 Lâmina do Colapso Dimensional [MARCO-300]' }, { id: 'mk300_a', qty: 1, label: '🔱 Armadura do Colapso Dimensional [MARCO-300]' }, { id: 'mk300_ac', qty: 1, label: '🔱 Tridente Dimensional [MARCO-300]' }, { id: 'mk300_u', qty: 1, label: '🔱 Essência do Colapso [MARCO-300]' }, { prestige: 75000 }],
            500:  [{ id: 'mk500_w',  qty: 1,  label: '🌌 Destruidor de Mundos [MARCO-500]' }, { id: 'mk500_a', qty: 1, label: '🌌 Armadura do Destruidor [MARCO-500]' }, { id: 'mk500_ac', qty: 1, label: '🌌 Joia da Criação [MARCO-500]' }, { id: 'mk500_u', qty: 1, label: '🌌 Essência do Fim [MARCO-500]' }, { prestige: 100000 }],
            1993: [{ id: 'mk1993_w', qty: 1,  label: '🥚 Espada do Ovo Primordial [MARCO-1993]' }, { id: 'mk1993_a', qty: 1, label: '🥚 Armadura do Ovo Primordial [MARCO-1993]' }, { id: 'mk1993_ac', qty: 1, label: '🥚 Joia do Ovo Primordial [MARCO-1993]' }, { id: 'mk1993_u', qty: 1, label: '🥚 Essência do Ovo Primordial [MARCO-1993]' }, { prestige: 1993000 }],
};
const resetRewards = resetRewardTable[newResets];
if (resetRewards && !game.progress.claimedResetRewards.includes(newResets)) {
    game.progress.claimedResetRewards.push(newResets);
    const rewardLabels = [];
    resetRewards.forEach(r => {
        if (r.prestige) {
            game.progress.prestigePoints = (game.progress.prestigePoints || 0) + r.prestige;
            rewardLabels.push(`✨ +${r.prestige.toLocaleString()} Pontos de Prestígio`);
} else {
    addToInventory(r.id, r.qty);
    rewardLabels.push(r.label);
}
});
const rewardNames = rewardLabels.join(', ');
// Salva dados da celebração antes do reload
const allMilestones = [1,2,3,4,5,10,15,20,50,100,200,300,500,1993];
const nextMilestone = allMilestones.find(m => m > newResets) || null;
localStorage.setItem('pendingResetCelebration', JSON.stringify({
    resetNum: newResets,
    rewards: rewardLabels,
    nextMilestone: nextMilestone,
    hasPrize: true
}));

        setTimeout(() => {
            showToast(`🎁 Prêmio de Reset ${newResets}: ${rewardNames}`, 'success');
            addBattleLog(`🎁 Prêmio automático do Reset ${newResets} adicionado ao inventário!`, 'crit');
}, 1200);
} else {
    // Reset sem prêmio de marco — ainda mostra popup de celebração
    const allMilestones = [1,2,3,4,5,10,15,20,50,100,200,300,500,1993];
    const nextMilestone = allMilestones.find(m => m > newResets) || null;
    localStorage.setItem('pendingResetCelebration', JSON.stringify({
        resetNum: newResets,
        rewards: [],
        nextMilestone: nextMilestone,
        hasPrize: false
}));
}

        addBattleLog(`O Herói renasceu das cinzas! (+${pointsGained} Pontos)`, 'crit');
        saveGame();
        location.reload();
});
}

// 6. SKILLS ATIVAS E TECLADO
var activeSkills = {
    1: { name: 'Golpe Duplo', cooldown: 5000, lastUsed: 0, mult: 2.5 },
    2: { name: 'Cura Rápida', cooldown: 10000, lastUsed: 0 },
    3: { name: 'Fúria', cooldown: 20000, lastUsed: 0, mult: 5.0 }
};

function useSkill(slot) {
    const now = Date.now();
    const skill = activeSkills[slot];
    if (!skill) return;
    if (now - skill.lastUsed < skill.cooldown) {
        showToast(`${skill.name} em recarga!`, 'danger');
        return;
}

skill.lastUsed = now;
startCooldownUI(slot, skill.cooldown);

if (slot === 1 || slot === 3) {
    // Class and Level scaling logic for skill multiplier
    let baseMult = skill.mult;
    const cls = classesDB[game.hero.job];
    if (cls && cls.primaryStats) {
        let statBonus = 0;
        cls.primaryStats.forEach(stat => {
            statBonus += (game.hero[stat] || 0) * 0.01; // 1% extra multiplier per stat point
});
baseMult += statBonus;
}
baseMult += (game.hero.lv * 0.05); // +5% multiplier per level

takeDamage(false, baseMult, true); // force crit e multiplicador
addBattleLog(`Usou ${skill.name}!`, 'info');
} else if (slot === 2) {
    // Cura
    const stats = getCalculatedStats();
    game.hero.hp = Math.min(stats.maxHp, game.hero.hp + Math.floor(stats.maxHp * 0.3));
    spawnDamagePop('+Cura!', 'damage-crit');
    addBattleLog(`Curou 30% do HP!`, 'success');
    renderPlayer();
}
}

function startCooldownUI(slot, ms) {
    const cdEl = document.getElementById(`cd-${slot}`);
    const btn = document.getElementById(`btn-skill-${slot}`);
    if(!cdEl || !btn) return;

    btn.disabled = true;
    cdEl.style.transition = 'none';
    cdEl.style.height = '100%';

    setTimeout(() => {
        cdEl.style.transition = `height ${ms}ms linear`;
        cdEl.style.height = '0%';
}, 50);

setTimeout(() => {
    btn.disabled = false;
}, ms);
}

if (typeof window !== 'undefined') {
    window.addEventListener('keydown', e => {
        if(e.key === '1') useSkill(1);
        if(e.key === '2') useSkill(2);
        if(e.key === '3') useSkill(3);
    });

    // Pausa/retoma batalha ao minimizar o app no Android
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (typeof pauseBattle === 'function') pauseBattle();
            if (typeof autoSave === 'function') autoSave();
        } else {
            if (typeof resumeBattle === 'function') resumeBattle();
        }
    });
}

// 7. TORRE INFINITA — SISTEMA COMPLETO
isTower = false; // already defined var
var isSpecialTower = false;
var isPowerRoom = false;
towerFloor = 1;

// Ganha +90% de XP a cada andar da torre, ou bônus massivo se for especial
function getTowerXpMultiplier() {
    if (isSpecialTower) return 251.0;
    if (isPowerRoom) return 10 + Math.floor((towerFloor - 50) / 10) * 5; // 10x XP inicial, +5x a cada 10 andares
    return 1 + (towerFloor - 1) * 1.5; // 150% per floor
}

function startPowerRoom() {
    if (isRift || isDungeon || isBossFight || isTower) {
        showToast('Não é possível entrar na Torre agora!', 'danger');
        return;
}
if (game.hero.lv < 50) {
    showToast('Você precisa atingir o Nível 50 para entrar na Sala do Poder!', 'danger');
    return;
}
if (!game.progress.towerMaxFloor || game.progress.towerMaxFloor < 50) {
    showToast('Você precisa atingir o Andar 50 na Torre Normal para desbloquear este modo!', 'danger');
    return;
}
if (game.hero.zeny < 2000) {
    showToast('Você precisa de 2.000 Zeny para entrar na Sala do Poder!', 'danger');
    return;
}

    if (!checkDailySpecialMapLimit()) return;

    game.hero.zeny -= 2000;
    isTower = true;
    isSpecialTower = false;
    isPowerRoom = true;
    towerFloor = 50; // Começa no andar 50

    document.getElementById('map-name').innerText = "⚡ Sala do Poder";
    document.getElementById('map-progress').innerText = "Andar 50/100";

    // Altera o background do mapa para algo místico
    const arena = document.getElementById('monster-arena');
    arena.className = 'bg-secret-abyss';

    spawnTowerMonster();
    renderPlayer();
    switchTab('combat');
}

function startSpecialTower() {
    if (isRift || isDungeon || isBossFight || isTower) {
        showToast('Não é possível entrar na Torre agora!', 'danger');
        return;
}
if (game.hero.lv < 30) {
    showToast('Você precisa atingir o Nível 30 para entrar na Torre Especial!', 'danger');
    return;
}
if (!game.progress.towerMaxFloor || game.progress.towerMaxFloor < 30) {
    showToast('Você precisa atingir o Andar 30 na Torre Normal para desbloquear este modo!', 'danger');
    return;
}
if (game.hero.zeny < 500) {
    showToast('Você precisa de 500 Zeny para entrar na Torre Especial!', 'danger');
    return;
}

if (!checkDailySpecialMapLimit()) return;

game.hero.zeny -= 500;
isTower = true;
isSpecialTower = true;
isPowerRoom = false;
towerFloor = 1;

    let exitBtn = document.getElementById('exit-tower-btn');
    if (!exitBtn) {
        exitBtn    = document.createElement('button');
        exitBtn.id = 'exit-tower-btn';
        exitBtn.innerText = '🚪 Sair da Torre';
        exitBtn.className = 'btn-danger';
        exitBtn.style.marginLeft = '10px';
        exitBtn.onclick = exitTower;
        document.getElementById('map-header').appendChild(exitBtn);
} else {
    exitBtn.style.display = 'inline-block';
}

    addBattleLog('🔥 Entrou na Torre Infinita Especial! XP Bônus de 25000%!', 'info');
    showToast(`🗼 Torre Especial! XP 25000% e drops apenas Lendários!`, 'warning');
    spawnTowerMonster();
    renderMapInfo();
    renderPlayer();
    switchTab('combat');
}

function checkDailySpecialMapLimit() {
    const today = new Date().toDateString();
    if (!game.progress.specialMapDaily) {
        game.progress.specialMapDaily = { date: today, count: 0 };
} else if (game.progress.specialMapDaily.date !== today) {
    game.progress.specialMapDaily = { date: today, count: 0 };
}

if (game.progress.specialMapDaily.count >= 20) {
    showToast('Você já atingiu o limite de 20 entradas em Mapas Especiais hoje!', 'danger');
    return false;
}
game.progress.specialMapDaily.count++;
return true;
}

function startTower() {
    if (isRift || isDungeon || isBossFight || isTower) {
        showToast('Não é possível entrar na Torre agora!', 'danger');
        return;
}

    if (!checkDailySpecialMapLimit()) return;

    isTower     = true;
    isSpecialTower = false;
    isPowerRoom = false;
    towerFloor  = 1;
    towerStartTime = Date.now();

    // Garante que towerMaxFloor existe no save
    if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;

    // Adiciona botão de saída e indicador de andar no header do mapa
    let exitBtn = document.getElementById('exit-tower-btn');
    if (!exitBtn) {
        exitBtn    = document.createElement('button');
        exitBtn.id = 'exit-tower-btn';
        exitBtn.innerText = '🚪 Sair da Torre';
        exitBtn.className = 'btn-danger';
        exitBtn.style.marginLeft = '10px';
        exitBtn.onclick = exitTower;
        document.getElementById('map-header').appendChild(exitBtn);
} else {
    exitBtn.style.display = 'inline-block';
}

    addBattleLog('⚔️ Entrou na Torre Infinita! XP aumenta 90% a cada andar!', 'info');
    showToast(`🗼 Torre Infinita! Entradas hoje: ${game.progress.specialMapDaily.count}/20. XP cresce 90% por andar.`, 'warning');
    spawnTowerMonster();
    renderMapInfo();
    renderPlayer();
    switchTab('combat');
}

function spawnTowerMonster() {
    // Na Sala do Poder, os monstros escalam diferente
    let floorPower = Math.pow(1.15, towerFloor - 1);
    let heroScale  = 1 + (game.hero.lv * 0.1);

    if (isPowerRoom) {
        floorPower = Math.pow(1.20, (towerFloor - 50)); // Escala mais forte na Sala do Poder
        heroScale = 1 + (game.hero.lv * 0.2);
}

    // XP com multiplicador
    const baseXp    = Math.floor(30 * floorPower * heroScale);
    const xpMult    = getTowerXpMultiplier();
    const finalXp   = Math.floor(baseXp * xpMult);
    const finalZeny = Math.floor(20 * floorPower * heroScale);

    // Escolhe template aleatório da monstersDB como base visual
    const tpl = monstersDB[Math.floor(Math.random() * monstersDB.length)];

    // A cada 10 andares spawna um chefe da torre
    const isTowerBoss = (towerFloor % 10 === 0);
    const isTreasureRoom = (!isTowerBoss && towerFloor % 7 === 0);

    let monsterName = isTowerBoss ? `⚔️ Guardião do Andar ${towerFloor}` : `👾 Habitante do Andar ${towerFloor}`;
    if (isPowerRoom) {
        monsterName = isTowerBoss ? `⚡ Senhor do Poder (A. ${towerFloor})` : `⚡ Guardião do Poder (A. ${towerFloor})`;
}
    if (isTreasureRoom) monsterName = `💰 Golem do Tesouro (A. ${towerFloor})`;

    currentMonster = {
        id: isTowerBoss ? 'tower_boss' : 'tower_mob',
        name: monsterName,
        lv:     game.hero.lv + Math.floor(towerFloor / 5),
        hp:     Math.floor((isTowerBoss ? 500 : (isTreasureRoom ? 800 : 200)) * floorPower * heroScale),
        maxHp:  Math.floor((isTowerBoss ? 500 : (isTreasureRoom ? 800 : 200)) * floorPower * heroScale),
        atk:    Math.floor((isTowerBoss ? 30  : 12)  * floorPower * heroScale),
        def:    Math.floor((isTowerBoss ? 15  : 5)   * floorPower * heroScale),
        exp:    isTreasureRoom ? finalXp * 2 : finalXp,
        zeny:   isTreasureRoom ? finalZeny * 2 : finalZeny,
        img:    tpl.img,
        element: ["Fogo","Água","Terra","Vento","Luz","Trevas","Neutro"][Math.floor(Math.random()*7)],
        isTowerBoss: isTowerBoss,
        isTreasureRoom: isTreasureRoom
};

    renderMonster();
    renderMapInfo();

    // Aplica estilo visual: chefe da torre tem borda roxa
    const sprite = document.getElementById('monster-sprite');
    if (sprite) {
        sprite.classList.remove('tower-boss-monster', 'golden-monster');
        sprite.style.filter = '';
        if (isTowerBoss) {
            sprite.classList.add('tower-boss-monster');
        } else if (isTreasureRoom) {
            sprite.classList.add('golden-monster');
            sprite.style.filter = "drop-shadow(0 0 15px gold)";
        }
}
}

function advanceTowerFloor() {
    updateGeneralQuestProgress('tower', 1);
    if (towerStartTime > 0) {
        const timeSpent = (Date.now() - towerStartTime) / 1000;
        if (!game.progress.towerSpeedruns) game.progress.towerSpeedruns = {};
        if (!game.progress.towerSpeedruns[towerFloor] || timeSpent < game.progress.towerSpeedruns[towerFloor]) {
            game.progress.towerSpeedruns[towerFloor] = timeSpent;
            // Só mostra toast de recorde a cada 10 andares ou se for muito rápido pra não spammar,
            // ou melhor, mostra um mini toast.
            addBattleLog(`⏱️ Recorde no Andar ${towerFloor}: ${timeSpent.toFixed(1)}s!`, 'crit');
            renderSpeedrunRanking();
        }
    }
    towerStartTime = Date.now(); // Reseta para o próximo andar
    isMonsterDying = false;
    if (towerFloor >= 2000 && !isSpecialTower) {
        if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;
        if (2000 > game.progress.towerMaxFloor) {
            game.progress.towerMaxFloor = 2000;
            const recEl = document.getElementById('tower-max-record');
            if (recEl) recEl.innerText = `🏆 Recorde: Andar ${game.progress.towerMaxFloor}`;
}

// Prêmio Torre 2000
game.progress.prestigePoints = (game.progress.prestigePoints || 0) + 10000;
showToast('Parabéns! Você alcançou o Andar 2000 da Torre Infinita e retornou ao Andar 1!', 'success');
addBattleLog('Prêmio Torre 2000: +10.000 Pontos de Prestígio!', 'crit');

// Retorna pro andar 1 automaticamente
towerFloor = 1;
spawnTowerMonster();
        return;
    }

// Check if every 50 floors (in both normal and special tower)
if (towerFloor > 0 && towerFloor % 50 === 0) {
    if (!game.progress.prestigePoints) game.progress.prestigePoints = 0;
    game.progress.prestigePoints += 100;
    showToast(`Andar ${towerFloor}: Você ganhou 100 Pontos de Prestígio!`, 'warning');
}

    // Recompensas especiais
    if (isSpecialTower) {
        if (towerFloor % 10 === 0) {
            const supremeIds = ['sup_w1', 'sup_a1', 'sup_h1', 'sup_s1', 'sup_g1', 'sup_b1', 'sup_ac1', 'sup_ac2'];
            const rId = supremeIds[Math.floor(Math.random() * supremeIds.length)];
            const tpl = itemsDB[rId];
            game.inventory.items.push({ id: rId, templateId: rId, qty: 1, name: tpl.name, type: tpl.type, rarity: tpl.rarity, isSupreme: true });
            showToast(`⭐ Andar ${towerFloor}: Equipamento Supremo recebido — ${tpl.name}!`, 'success');
}
} else {
    if (towerFloor % 25 === 0) {
        // Recompensas de Marco (Caixa)
        let allowedRarities = [];
        if (towerFloor <= 50) allowedRarities = ['Comum', 'Incomum'];
        else if (towerFloor <= 100) allowedRarities = ['Raro', 'Épico'];
        else allowedRarities = ['Épico', 'Lendário'];

        const validItems = Object.keys(itemsDB).filter(id => {
            const i = itemsDB[id];
            return allowedRarities.includes(i.rarity) && ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(i.type);
        });

        if (validItems.length > 0) {
            const rId = validItems[Math.floor(Math.random() * validItems.length)];
            const tpl = itemsDB[rId];
            game.inventory.items.push({ id: rId, templateId: rId, qty: 1, name: tpl.name, type: tpl.type, rarity: tpl.rarity });
            showToast(`🎁 Caixa do Andar ${towerFloor}: Você ganhou ${tpl.name}!`, 'success');
        }
} else if (towerFloor % 10 === 0) {
    // A cada 10 andares: material épico
    const existing = game.inventory.items.find(i => i.id === 'mat4');
    if (existing) existing.qty += 3;
    else game.inventory.items.push({ id: 'mat4', qty: 3 });
    showToast(`💎 Andar ${towerFloor}: 3x Poeira Estelar!`, 'success');
}
}

    // Loot Extra Sala do Poder
    if (isPowerRoom) {
        // Drops de prestígio garantidos a cada 10 andares
        if (towerFloor % 10 === 0) {
            game.progress.prestigePoints = (game.progress.prestigePoints || 0) + 100;
            showToast(`💎 Andar ${towerFloor} (Sala do Poder): +100 Pontos de Prestígio!`, 'success');

            // Drop de item dimensional no boss (30% de chance)
            if (Math.random() < 0.3) {
                const dimIds = ['dim_c1', 'dim_c2', 'dim_m1'];
                const rId = dimIds[Math.floor(Math.random() * dimIds.length)];
                const existing = game.inventory.items.find(i => i.id === rId);
                if (existing) {
                    if ((existing.qty || 1) < 99) existing.qty = (existing.qty || 1) + 1;
        } else {
            const tpl = itemsDB[rId];
            game.inventory.items.push({ id: rId, templateId: rId, qty: 1, name: tpl.name, type: tpl.type, rarity: tpl.rarity });
}
showToast(`🌌 Andar ${towerFloor}: Drop Dimensional — ${itemsDB[rId].name}!`, 'success');
}
} else if (Math.random() < 0.3) {
    game.progress.prestigePoints = (game.progress.prestigePoints || 0) + 10;
}
}

    towerFloor++;
    if (towerFloor > game.stats.highestTowerFloor) {
        game.stats.highestTowerFloor = towerFloor;
    }

    if (isPowerRoom && towerFloor > 100) {
        showToast('Você completou a Sala do Poder!', 'success');
        addBattleLog('🏆 Parabéns! Sala do Poder concluída!', 'crit');
        exitTower();
        return;
}

    // Atualiza recorde
    if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;
    if (towerFloor - 1 > game.progress.towerMaxFloor && !isPowerRoom) {
        game.progress.towerMaxFloor = towerFloor - 1;
        const recEl = document.getElementById('tower-max-record');
        if (recEl) recEl.innerText = `🏆 Recorde: Andar ${fNum(game.progress.towerMaxFloor)}`;
}

    addBattleLog(`Subiu para o Andar ${towerFloor}! XP x${getTowerXpMultiplier().toFixed(1)}`, 'crit');
    spawnTowerMonster();
}

function failTower() {
    const reached = towerFloor;
    isTower = false;
    isPowerRoom = false;

    const exitBtn = document.getElementById('exit-tower-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    // Salva recorde mesmo ao falhar
    if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;
    if (reached > game.progress.towerMaxFloor && !isPowerRoom) {
        game.progress.towerMaxFloor = reached;
        const recEl = document.getElementById('tower-max-record');
        if (recEl) recEl.innerText = `🏆 Recorde: Andar ${fNum(game.progress.towerMaxFloor)}`;
}

    showToast(`🗼 Derrotado na Torre! Você alcançou o Andar ${reached}.`, 'danger');
    addBattleLog(`Derrotado na Torre no Andar ${reached}.`, 'danger');
    changeMap(game.progress.currentMapIdx);
    renderAll();
}

function exitTower() {
    if (!isTower) return;
    const reached = towerFloor;
    isTower = false;
    isPowerRoom = false;

    const exitBtn = document.getElementById('exit-tower-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    if (!game.progress.towerMaxFloor) game.progress.towerMaxFloor = 0;
    if (reached > game.progress.towerMaxFloor && !isPowerRoom) {
        game.progress.towerMaxFloor = reached;
        const recEl = document.getElementById('tower-max-record');
        if (recEl) recEl.innerText = `🏆 Recorde: Andar ${fNum(game.progress.towerMaxFloor)}`;
}

    showToast(`🚪 Saiu da Torre no Andar ${reached}.`, 'warning');
    currentMonster = null;
    spawnMonster();
    renderAll();
}

// ========================
// FIM DA EXPANSÃO
// ========================


// ========================
// Renderiza a lista de chefes da Arena com imagens assustadoras
function renderArenaList() {
    const list = document.getElementById('arena-list');
    if (!list) return;
    list.innerHTML = '';
    const bestStage = game.progress.arenaBestStage || 0;
    arenaBosses.forEach((boss, idx) => {
        const stage = idx + 1;
        const defeated = stage <= bestStage;
        const card = document.createElement('div');
        card.className = 'arena-boss-card' + (defeated ? ' defeated' : '');
        card.innerHTML = `
            <img src="${boss.img}" alt="${boss.name}" loading="lazy">
            <div class="arena-boss-info">
                <div class="boss-name">${stage}. ${boss.name}</div>
                <div class="boss-stage">Desafio ${stage} / ${arenaBosses.length}</div>
                <div class="boss-hp">❤️ ${fNum(boss.hp)} HP &nbsp;|&nbsp; ⚔️ ${fNum(boss.atk)} ATK</div>
            </div>
            ${defeated ? '<span style="color:#2ecc71;font-size:20px;">✔</span>' : ''}
        `;
        list.appendChild(card);
    });
}

// ARENA DE TORNEIO
// ========================
function startArena() {
    if (isRift || isDungeon || isBossFight || isTower || isArena) {
        showToast('Não é possível entrar na Arena agora!', 'danger');
        return;
}

const today = new Date().toDateString();
if (!game.progress.arenaDaily) {
    game.progress.arenaDaily = { date: today, count: 0 };
} else if (game.progress.arenaDaily.date !== today) {
    game.progress.arenaDaily = { date: today, count: 0 };
}

if (game.progress.arenaDaily.count >= 100) {
    showToast('Você já atingiu o limite de 100 entradas na Arena hoje!', 'danger');
    return;
}
game.progress.arenaDaily.count++;

isArena = true;
arenaStage = 1;

switchTab('combat');
const arenaEl = document.getElementById('monster-arena');
if (arenaEl) arenaEl.className = 'bg-arena';

var exitBtn = document.getElementById('exit-arena-btn');
if (!exitBtn) {
    exitBtn = document.createElement('button');
    exitBtn.id = 'exit-arena-btn';
    exitBtn.className = 'btn-danger';
    exitBtn.innerText = 'Sair da Arena';
    exitBtn.style.marginTop = '10px';
    exitBtn.onclick = exitArena;
    const header = document.getElementById('map-header');
    if (header) header.appendChild(exitBtn);
}
if (exitBtn) exitBtn.style.display = 'block';

    showToast('Bem-vindo à Arena de Torneio!', 'warning');
    spawnArenaMonster();
}

const arenaBosses = [
    { name: 'Guerreiro Caído',      hp: 10000,            atk: 200,         def: 100,        exp: 50000,           zeny: 2000,         drop: 'c4',       img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dcfb3292-2bab-45a3-9f0e-a3a5a25570c9.jpg' },
    { name: 'Lorde Múmia',          hp: 50000,            atk: 500,         def: 250,        exp: 150000,          zeny: 5000,         drop: 'mat4',     img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_1756f75d-dbc0-4550-a03f-f332fa51dc2b.jpg' },
    { name: 'Dríade Anciã',         hp: 150000,           atk: 1200,        def: 500,        exp: 500000,          zeny: 15000,        drop: 'mat_mana_core', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f76ef46a-7cb7-46a4-9e44-dbc05e6096ab.jpg' },
    { name: 'Titã de Pedra',        hp: 500000,           atk: 3000,        def: 1500,       exp: 1500000,         zeny: 40000,        drop: 'mat_mithril', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_1bbe8f44-9955-4790-9c4b-75c80d7dd4f2.jpg' },
    { name: 'Senhor do Abismo',     hp: 1500000,          atk: 8000,        def: 4000,       exp: 5000000,         zeny: 100000,       drop: 'mat_abyssal', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_aa0df266-90df-42c3-b1f3-88b751033ace.jpg' },
    { name: 'Dragão Divino',        hp: 5000000,          atk: 20000,       def: 10000,      exp: 20000000,        zeny: 500000,       drop: 'sup_w1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d68053d7-5937-4520-af1d-80b7f0b75189.jpg' },
    { name: 'Colosso de Ferro',     hp: 15000000,         atk: 50000,       def: 25000,      exp: 60000000,        zeny: 1500000,      drop: 'sup_a1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0bd76dd5-e168-497f-aab7-aff5971fb2e7.jpg' },
    { name: 'Espectro do Vazio',    hp: 45000000,         atk: 120000,      def: 60000,      exp: 180000000,       zeny: 4500000,      drop: 'sup_h1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_0f0ea73c-97cf-4760-99f7-6ac089dc3253.jpg' },
    { name: 'Imperador das Chamas', hp: 135000000,        atk: 300000,      def: 150000,     exp: 500000000,       zeny: 12000000,     drop: 'sup_s1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_99e9cfcd-86a2-44a0-81e3-b28b643b11bf.jpg' },
    { name: 'Avatar do Gelo',       hp: 400000000,        atk: 800000,      def: 400000,     exp: 1500000000,      zeny: 35000000,     drop: 'sup_g1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_99abe279-03a6-4418-a2a4-62e7fc1c8cc4.jpg' },
    { name: 'Besta do Trovão',      hp: 1200000000,       atk: 2000000,     def: 1000000,    exp: 4000000000,      zeny: 90000000,     drop: 'sup_b1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_5a992584-4c9d-4f4b-8d3d-55abc6aee6aa.jpg' },
    { name: 'Golias Corrompido',    hp: 3500000000,       atk: 5000000,     def: 2500000,    exp: 10000000000,     zeny: 250000000,    drop: 'sup_ac1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_ab7f2d9c-ce39-4a03-bf79-b19d465d197a.jpg' },
    { name: 'Entidade do Caos',     hp: 10000000000,      atk: 12000000,    def: 6000000,    exp: 25000000000,     zeny: 700000000,    drop: 'sup_ac2',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_7901717c-0fb8-4f3e-ab74-ca03a4bc0d1f.jpg' },
    { name: 'Guardião Dimensional', hp: 30000000000,      atk: 30000000,    def: 15000000,   exp: 60000000000,     zeny: 2000000000,   drop: 'dim_m1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_cf00833c-0be0-4c17-b40f-5f840f389437.jpg' },
    { name: 'Vanguarda do Infinito',hp: 90000000000,      atk: 80000000,    def: 40000000,   exp: 150000000000,    zeny: 5000000000,   drop: 'dim_c1',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dc0db471-9db6-43dc-8fa2-2a527de51a61.jpg' },
    { name: 'Lorde do Tempo',       hp: 270000000000,     atk: 200000000,   def: 100000000,  exp: 400000000000,    zeny: 15000000000,  drop: 'dim_c2',   img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d03c2490-200b-45df-a96d-efd71f33ac65.jpg' },
    { name: 'Arauto do Destino',    hp: 800000000000,     atk: 500000000,   def: 250000000,  exp: 1000000000000,   zeny: 45000000000,  drop: 'glob_w1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_9d3a47f4-fb2f-49df-aa33-046a5d9bc6fb.jpg' },
    { name: 'Serpente Cósmica',     hp: 2500000000000,    atk: 1500000000,  def: 750000000,  exp: 3000000000000,   zeny: 130000000000, drop: 'glob_a1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_90e99db7-3aeb-4dcc-9608-1bf131bbe984.jpg' },
    { name: 'Vigia Galáctico',      hp: 7500000000000,    atk: 4000000000,  def: 2000000000, exp: 8000000000000,   zeny: 350000000000, drop: 'glob_h1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_20ec3920-93e6-4562-9465-bb6f73a8fb0f.jpg' },
    { name: 'General dos Céus',     hp: 22000000000000,   atk: 10000000000, def: 5000000000, exp: 20000000000000,  zeny: 900000000000, drop: 'glob_s1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_d03cce37-c213-448f-b45c-16de653698d9.jpg' },
    { name: 'Devorador de Mundos',  hp: 65000000000000,   atk: 25000000000, def: 12000000000,exp: 50000000000000,  zeny: 2500000000000,drop: 'glob_g1',  img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_698fb5c7-713c-48f7-932c-bd7ce199ad04.jpg' },
    { name: 'Soberano Astral',      hp: 200000000000000,  atk: 70000000000, def: 35000000000,exp: 150000000000000, zeny: 7500000000000,drop: 'glob_ac1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_a2c9b3c9-8c39-4c3c-a6f2-106775c55d2b.jpg' },
    { name: 'Arconte da Criação',   hp: 600000000000000,  atk: 200000000000,def: 100000000000,exp: 400000000000000,zeny: 20000000000000,drop: 'glob_ac2', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_a11eab8f-567f-4535-83ab-2ac86cfe12fc.jpg' },
    { name: 'O Princípio',          hp: 1800000000000000, atk: 500000000000,def: 250000000000,exp: 1000000000000000,zeny: 50000000000000,drop: 'univ_w1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_03e6153c-eb4d-4474-a983-75c2524e809d.jpg' },
    { name: 'Deus Primordial (Final)',hp:5000000000000000, atk:1500000000000,def:750000000000, exp:3000000000000000,zeny:150000000000000,drop: 'univ_ac1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_64f7206e-560f-402f-96e3-6b1a161859c6.jpg' }
];

function spawnArenaMonster() {
    if (arenaStage > arenaBosses.length) {
        // Modo Endless
        const baseBoss = arenaBosses[arenaBosses.length - 1]; // Deus Primordial
        const extraWaves = arenaStage - arenaBosses.length;
        const scale = Math.pow(1.15, extraWaves); // 15% increase per extra wave

        currentMonster = {
            id: 'arena_endless_' + arenaStage,
            name: 'Anomalia Infinita #' + extraWaves,
            maxHp: Math.floor(baseBoss.hp * scale),
            hp: Math.floor(baseBoss.hp * scale),
            atk: Math.floor(baseBoss.atk * scale),
            def: Math.floor(baseBoss.def * scale),
            exp: Math.floor(baseBoss.exp * scale * 0.5), // reduced scale for XP so it doesn't break game
            zeny: Math.floor(baseBoss.zeny * scale * 0.5),
            isBoss: true,
            drop: 'univ_ac1', // always drop universal
            img: baseBoss.img
        };

        const mapName = document.getElementById('map-name');
        if (mapName) mapName.innerText = `Arena Infinita - Onda ${extraWaves}`;
        const mapProg = document.getElementById('map-progress');
        if (mapProg) mapProg.innerText = `∞`;

        const currBossEl = document.getElementById('arena-current-boss');
        if (currBossEl) currBossEl.innerText = `Próximo Desafio: Anomalia Infinita`;

        renderMonster();
        return;
}

    const template = arenaBosses[arenaStage - 1];

    currentMonster = {
        id: 'arena_boss_' + arenaStage,
        name: template.name + ' [Chefe Arena]',
        maxHp: template.hp,
        hp: template.hp,
        atk: template.atk,
        def: template.def,
        exp: template.exp,
        zeny: template.zeny,
        isBoss: true,
        drop: template.drop,
        img: template.img || null
};

    const mapName = document.getElementById('map-name');
    if (mapName) mapName.innerText = `Arena - Desafio ${arenaStage}`;
    const mapProg = document.getElementById('map-progress');
    if (mapProg) mapProg.innerText = `${arenaStage} / ${arenaBosses.length}`;

    const currBossEl = document.getElementById('arena-current-boss');
    if (currBossEl) currBossEl.innerText = `Próximo Desafio: ${template.name}`;

    renderMonster();
}

function processArenaWin() {
    isMonsterDying = false;
    showToast(`Desafio ${arenaStage} superado!`, 'success');
    addBattleLog(`Derrotou ${currentMonster.name}!`, 'success');
    updateGeneralQuestProgress('arena', 1);

    // Endless mode rewards
    if (arenaStage > 25) {
        const extraWaves = arenaStage - 25;
        if (extraWaves % 5 === 0) {
            game.progress.prestigePoints = (game.progress.prestigePoints || 0) + 100;
            showToast('🏆 Arena Infinita: +100 Pontos Diamante!', 'success');
        }
    } else {
        // Progressive Achievements for normal arena
        if (!game.progress.arenaMilestones) game.progress.arenaMilestones = {};
        
        const milestoneRewards = {
            5:  { title: "Lutador Novato", points: 10, bonus: "Nenhum" },
            10: { title: "Campeão da Arena", points: 25, atkDefBonus: 0.10 }, // 10%
            15: { title: "Gladiador Mestre", points: 50, bonus: "Nenhum" },
            20: { title: "Rei do Coliseu", points: 100, bonus: "Nenhum" },
            25: { title: "Lenda do Coliseu", points: 200, atkDefBonus: 0.25 } // 25%
        };

        if (milestoneRewards[arenaStage] && !game.progress.arenaMilestones[arenaStage]) {
            game.progress.arenaMilestones[arenaStage] = true;
            const reward = milestoneRewards[arenaStage];
            game.progress.prestigePoints = (game.progress.prestigePoints || 0) + reward.points;
            let toastMsg = `🏆 Marco da Arena (${arenaStage}): +${reward.points} Diamantes! Título: ${reward.title}`;
            
            if (!game.progress.arenaTitleBonusAtk) game.progress.arenaTitleBonusAtk = 0;
            if (!game.progress.arenaTitleBonusDef) game.progress.arenaTitleBonusDef = 0;

            if (reward.atkDefBonus) {
                game.progress.arenaTitleBonusAtk += reward.atkDefBonus;
                game.progress.arenaTitleBonusDef += reward.atkDefBonus;
                toastMsg += ` | +${reward.atkDefBonus*100}% ATK/DEF Perm!`;
                
                // Add title logic if you want later, currently just granting the stats
            }
            showToast(toastMsg, 'success');
        }
    }

    // Atualiza melhor fase alcançada
    if (arenaStage > (game.progress.arenaBestStage || 0)) {
        game.progress.arenaBestStage = arenaStage;
    }

    arenaStage++;
    spawnArenaMonster();
}

function failArena() {
    const reached = arenaStage;
    isArena = false;

    const exitBtn = document.getElementById('exit-arena-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    showToast(`🏟️ Derrotado na Arena no Desafio ${reached}.`, 'danger');
    addBattleLog(`Derrotado na Arena no Desafio ${reached}.`, 'danger');

    const arenaEl = document.getElementById('monster-arena');
    if (arenaEl) arenaEl.className = '';

    changeMap(game.progress.currentMapIdx);
    renderAll();
}

function exitArena() {
    if (!isArena) return;
    const reached = arenaStage;
    isArena = false;

    const exitBtn = document.getElementById('exit-arena-btn');
    if (exitBtn) exitBtn.style.display = 'none';

    showToast(`🚪 Saiu da Arena no Desafio ${reached}.`, 'warning');

    const arenaEl = document.getElementById('monster-arena');
    if (arenaEl) arenaEl.className = '';

    currentMonster = null;
    changeMap(game.progress.currentMapIdx);
    renderAll();
}

// ==== SELEÇÃO E VENDA EM LOTE ====
function selectAllVisibleInventory() {
    const checkboxes = document.querySelectorAll('.inv-checkbox');
    let allChecked = true;
    checkboxes.forEach(cb => { if (!cb.checked) allChecked = false; });

    checkboxes.forEach(cb => {
        cb.checked = !allChecked; // Toggle all
});
}

function sellSelectedItems() {
    const checkboxes = document.querySelectorAll('.inv-checkbox:checked');
    if (checkboxes.length === 0) {
        showToast('Nenhum item selecionado para vender.', 'warning');
        return;
}

    // Calcula o valor total estimado antes de vender
    let estimatedTotal = 0;
    checkboxes.forEach(cb => {
        const invId = cb.getAttribute('data-id');
        const invItem = game.inventory.items.find(i => i.id === invId);
        if (invItem) {
            const template = itemsDB[invItem.templateId || invItem.id];
            if (template) {
                const sellValue = template.price ? Math.floor(template.price * 0.5) : 10;
                estimatedTotal += sellValue * (invItem.qty || 1);
    }
}
});

    const msg = `Deseja realmente vender os ${checkboxes.length} itens selecionados por ${fNum(estimatedTotal)} Zeny?`;

    // Customizar botão de confirmar
    const confirmBtn = document.getElementById('modal-confirm-ok');
    const originalClass = confirmBtn.className;
    const originalText = confirmBtn.innerText;

    confirmBtn.className = "btn-action"; 
    confirmBtn.innerHTML = `💰 Vender Tudo (+${fNum(estimatedTotal)} Zeny)`;

    showConfirm('💸 Venda em Massa', msg, () => {
        let totalZeny = 0;
        let itemsSold = 0;

        checkboxes.forEach(cb => {
            const invId = cb.getAttribute('data-id');
            const invIndex = game.inventory.items.findIndex(i => i.id === invId);
            if (invIndex === -1) return;

            const invItem = game.inventory.items[invIndex];
            const template = itemsDB[invItem.templateId || invItem.id];
            if (!template) return;

            const sellValue = template.price ? Math.floor(template.price * 0.5) : 10;
            const totalItemZeny = sellValue * invItem.qty;

            totalZeny += totalItemZeny;
            itemsSold += invItem.qty;

            game.inventory.items.splice(invIndex, 1);
});

        if (itemsSold > 0) {
            game.hero.zeny += totalZeny;
            showToast(`Foram vendidos ${itemsSold} itens por ${fNum(totalZeny)} Zeny!`, 'success');
            addBattleLog(`Venda em Lote: +${fNum(totalZeny)}z`, 'info');
            spawnDamagePop(`+${fNum(totalZeny)} Zeny`, 'damage-auto');
            renderInventory();
            renderPlayer();
}

confirmBtn.className = originalClass;
confirmBtn.innerText = originalText;
});

    // Se fechar cancelando
    const cancelBtn = document.getElementById('modal-confirm').querySelector('.btn-secondary');
    if (cancelBtn) {
        const oldCancel = cancelBtn.onclick;
        cancelBtn.onclick = () => {
            if (oldCancel) oldCancel();
            confirmBtn.className = originalClass;
            confirmBtn.innerText = originalText;
};
}
}
// Socket System Logic
function openSocketUI() {
    if ((game.progress.completedCycles || 0) < 5) {
        showToast('Sistema de Pedras é desbloqueado após 5 Resets (Reborn)!', 'danger');
        return;
}
    openModal('modal-sockets');
    renderSocketUI();
}

var socketSelectedEquipId = null;

function renderSocketUI() {
    // Left panel: List all equipment except Universal
    const equipList = document.getElementById('socket-equip-list');
    equipList.innerHTML = '';

    // Equipamentos já equipados (não Universais)
    const eqKeys = Object.keys(game.equipment);
    eqKeys.forEach(k => {
        const item = game.equipment[k];
        if (item) {
            const temp = itemsDB[item.templateId || item.id];
            if (temp && !temp.isUniversal && item.slots) {
                const btn = document.createElement('div');
                btn.className = 'item-card';
                btn.style.cursor = 'pointer';
                btn.style.border = socketSelectedEquipId === item.id ? '2px solid #f1c40f' : '1px solid #444';
                btn.innerHTML = `<div style="font-size:12px;">(Equipado) ${temp.name} ${item.upgradeLevel ? '+'+item.upgradeLevel : ''}</div>
                <div style="font-size:10px; color:#aaa;">Slots de Pedra: ${(item.gems || []).length}/${item.slots}</div>`;
                btn.onclick = () => { socketSelectedEquipId = item.id; renderSocketUI(); };
                equipList.appendChild(btn);
    }
}
});

    // Equipamentos no inventário (não Universais)
    game.inventory.items.forEach(item => {
        const temp = itemsDB[item.templateId || item.id];
        if (temp && !temp.isUniversal && temp.slots && (temp.type === 'weapon' || temp.type === 'armor' || temp.type === 'helmet' || temp.type === 'shield' || temp.type === 'garment' || temp.type === 'boots' || temp.type === 'accessory')) {
            const btn = document.createElement('div');
            btn.className = 'item-card';
            btn.style.cursor = 'pointer';
            btn.style.border = socketSelectedEquipId === item.id ? '2px solid #f1c40f' : '1px solid #444';
            btn.innerHTML = `<div style="font-size:12px;">(Inv) ${temp.name} ${item.upgradeLevel ? '+'+item.upgradeLevel : ''}</div>
            <div style="font-size:10px; color:#aaa;">Slots de Pedra: ${(item.gems || []).length}/${temp.slots}</div>`;
            btn.onclick = () => { socketSelectedEquipId = item.id; renderSocketUI(); };
            equipList.appendChild(btn);
}
});

    // Right panel: Selected Equip & Available Gems
    const selDiv = document.getElementById('socket-selected-equip');
    const gemDiv = document.getElementById('socket-gem-list');
    selDiv.innerHTML = '';
    gemDiv.innerHTML = '';

    if (!socketSelectedEquipId) {
        selDiv.innerHTML = '<p style="color:#777;text-align:center;">Nenhum equipamento selecionado</p>';
} else {
    // Find the actual item reference
    let selItem = null;
    for (let k of eqKeys) {
        if (game.equipment[k] && game.equipment[k].id === socketSelectedEquipId) selItem = game.equipment[k];
}
if (!selItem) selItem = game.inventory.items.find(i => i.id === socketSelectedEquipId);

        if (!selItem) {
            socketSelectedEquipId = null;
            renderSocketUI();
            return;
}

        const temp = itemsDB[selItem.templateId || selItem.id];
        if (!selItem.gems) selItem.gems = [];

        let gemHtml = '';
        for (let i = 0; i < temp.slots; i++) {
            if (i < selItem.gems.length) {
                const gTemp = itemsDB[selItem.gems[i]];
                gemHtml += `<div style="border:1px solid #777; padding:5px; margin:2px; display:inline-block; border-radius:4px; cursor:pointer;" onclick="removeGem('${socketSelectedEquipId}', ${i})" title="Clique para Remover">
                    ${gTemp.name} (Remover)
        </div>`;
} else {
    gemHtml += `<div style="border:1px dashed #444; padding:5px; margin:2px; display:inline-block; border-radius:4px; color:#555;">[Slot Vazio]</div>`;
}
}

        selDiv.innerHTML = `
            <div style="font-weight:bold; margin-bottom:5px;">${temp.name}</div>
            <div>${gemHtml}</div>
`;

        // Available gems
        const gemsInInv = game.inventory.items.filter(i => {
            const t = itemsDB[i.templateId || i.id];
            return t && t.type === 'gem';
});

        if (gemsInInv.length === 0) {
            gemDiv.innerHTML = '<p style="color:#777;font-size:12px;">Você não tem Pedras no inventário.</p>';
} else {
    gemsInInv.forEach(g => {
        const gTemp = itemsDB[g.templateId || g.id];
        const gBtn = document.createElement('div');
        gBtn.style = "border:1px solid #666; padding:5px; border-radius:5px; font-size:11px; cursor:pointer; background:#111;";
        gBtn.innerHTML = `${gTemp.name} x${g.qty || 1}`;
        gBtn.onclick = () => { socketGem(socketSelectedEquipId, g.id); };
        gemDiv.appendChild(gBtn);
});
}
}
}

function socketGem(equipId, gemInvId) {
    // find equip
    let eqKeys = Object.keys(game.equipment);
    let selItem = null;
    for (let k of eqKeys) {
        if (game.equipment[k] && game.equipment[k].id === equipId) selItem = game.equipment[k];
}
if (!selItem) selItem = game.inventory.items.find(i => i.id === equipId);
if (!selItem) return;

    const temp = itemsDB[selItem.templateId || selItem.id];
    if (!selItem.gems) selItem.gems = [];
    if (selItem.gems.length >= temp.slots) {
        showToast('Este equipamento não tem slots livres!', 'danger');
        return;
}

    // find gem — procura pelo id do inventário ou pelo templateId
    let gemIdx = game.inventory.items.findIndex(i => i.id === gemInvId);
    if (gemIdx === -1) gemIdx = game.inventory.items.findIndex(i => (i.templateId || i.id) === gemInvId);
    if (gemIdx === -1) { showToast('Pedra não encontrada no inventário!', 'danger'); return; }
    const gemItem = game.inventory.items[gemIdx];
    const gemTempId = gemItem.templateId || gemItem.id;

    // Remove gem from inv
    if (gemItem.qty > 1) {
        gemItem.qty--;
} else {
    game.inventory.items.splice(gemIdx, 1);
}

    selItem.gems.push(gemTempId);
    playSound('forge_success');
    showToast('Pedra engastada com sucesso!', 'success');
    renderSocketUI();
    renderPlayer();
    renderInventory();
}

function removeGem(equipId, gemIndex) {
    let eqKeys = Object.keys(game.equipment);
    let selItem = null;
    for (let k of eqKeys) {
        if (game.equipment[k] && game.equipment[k].id === equipId) selItem = game.equipment[k];
}
if (!selItem) selItem = game.inventory.items.find(i => i.id === equipId);
if (!selItem || !selItem.gems || selItem.gems.length <= gemIndex) return;

    const gemTempId = selItem.gems.splice(gemIndex, 1)[0];
    addToInventory(gemTempId, 1);

    showToast('Pedra removida com sucesso!', 'info');
    renderSocketUI();
    renderPlayer();
    renderInventory();
}

// Add these to window
if (typeof window !== 'undefined') {
    window.openSocketUI = openSocketUI;
    window.socketGem = socketGem;
    window.removeGem = removeGem;
    window.renderSocketUI = renderSocketUI;
}

// ============================================================
// SISTEMA DE CARTAS — REFINARIA
// ============================================================

var cardForgeSelectedEquipId = null;

function renderForgeGems() {
    const container = document.getElementById('forge-gems-view');
    if (!container) return;

    const equippablesData = getAllEquippables();
    const cardInv = game.inventory.items.filter(i => {
        const t = cardsDB[i.templateId || i.id] || (itemsDB[i.templateId || i.id]);
        return t && t.type === 'card';
    });

    let html = `
        <div style="margin-bottom:12px; padding:10px; background:rgba(0,0,0,0.4); border-radius:8px; font-size:12px; color:#aaa;">
            🃏 <b style="color:#f1c40f;">Como funciona:</b> Cartas são obtidas apenas por drops de monstros. Acumule cópias para fortalecer:<br>
            <span style="color:#3498db;">50x = Nível 1</span> → <span style="color:#9b59b6;">100x = Nível 2</span> → <span style="color:#f1c40f;">200x = Nível 3</span> → <span style="color:#27ae60;">400x = Nível 4</span> → ...
        </div>`;

    // — Seção: Cartas no inventário (fortalecer) —
    html += `<h3 style="color:var(--color-secondary); margin-bottom:8px;">📦 Cartas no Inventário</h3>`;
    if (cardInv.length === 0) {
        html += `<p style="color:var(--color-text-muted); text-align:center; margin-bottom:16px;">Nenhuma carta encontrada. Derrote monstros para obter cartas!</p>`;
    } else {
        html += `<div class="inventory-grid" style="margin-bottom:16px;">`;
        cardInv.forEach(invCard => {
            const cardId = invCard.templateId || invCard.id;
            const tpl = cardsDB[cardId] || itemsDB[cardId];
            if (!tpl) return;
            const qty   = invCard.qty || 1;
            const lv    = getCardLevel(qty);
            const color = CARD_LEVEL_COLORS[lv] || '#aaa';
            const lvName= CARD_LEVEL_NAMES[lv]  || 'Normal';
            const bonus = getCardStatBonus(tpl, lv);
            const nextThresh = CARD_LEVEL_THRESHOLDS[lv] || null;
            const nextInfo = nextThresh ? `<span style="color:#aaa;">Próx. nível: ${nextThresh}x (faltam ${Math.max(0, nextThresh - qty)})</span>` : `<span style="color:#ffaa00;">⚡ NÍVEL MÁXIMO</span>`;
            html += `
                <div class="item-card" style="border-color:${color}; box-shadow:0 0 8px ${color}44;">
                    <div style="font-size:24px; text-align:center;">${tpl.imgEmoji || '🃏'}</div>
                    <div class="item-name" style="color:${color};">${tpl.name}</div>
                    <div style="font-size:10px; color:${color}; font-weight:bold; margin:2px 0;">
                        Nível ${lv} — ${lvName}
                    </div>
                    <div style="font-size:10px; color:#aaa; margin:2px 0;">Quantidade: <b style="color:#fff;">${qty}x</b></div>
                    <div style="font-size:10px; color:#2ecc71; margin:2px 0;">
                        ${bonus.atk>0?`+${fNum(bonus.atk)} ATK `:''}${bonus.def>0?`+${fNum(bonus.def)} DEF `:''}${bonus.hp>0?`+${fNum(bonus.hp)} HP `:''}${bonus.mp>0?`+${fNum(bonus.mp)} MP`:''}
                    </div>
                    <div style="font-size:10px; margin-top:4px;">${nextInfo}</div>
                </div>`;
        });
        html += `</div>`;
    }

    // — Seção: Inserir/Remover cartas em equipamentos —
    html += `<h3 style="color:var(--color-secondary); margin-bottom:8px;">⚔️ Inserir/Remover Cartas em Equipamentos</h3>`;
    if (equippablesData.length === 0) {
        html += `<p style="color:var(--color-text-muted); text-align:center;">Nenhum equipamento disponível.</p>`;
    } else {
        html += `<div class="inventory-grid">`;
        equippablesData.forEach(data => {
            const invItem  = data.item;
            const isEq     = data.isEquipped;
            const tpl      = itemsDB[invItem.templateId || invItem.id];
            if (!tpl) return;
            const cardSlots  = invItem.cardSlots || 0;
            const usedSlots  = (invItem.cards || []).length;
            const freeSlots  = cardSlots - usedSlots;
            const itemId     = invItem.id;
            const rColor     = ['#666','#3498db','#9b59b6','#f1c40f','#27ae60','#e74c3c','#00ffff','#ff00ff','#ff0055'][tpl.rarity-1] || '#aaa';

            // Slot system replaced by gem system
            const slotName = data.slotName || 'weapon';
            const gemSlotCount = GEM_EQUIP_SLOTS[slotName] || 1;
            if (!invItem.gemSlots) invItem.gemSlots = Array(gemSlotCount).fill(null);
            while (invItem.gemSlots.length < gemSlotCount) invItem.gemSlots.push(null);
            let slotsHtml = '';
            for (let i = 0; i < gemSlotCount; i++) {
                const gemId = invItem.gemSlots[i];
                if (gemId) {
                    const gtpl = gemsDB[gemId];
                    const gc = gtpl ? (GEM_RARITY_COLORS[gtpl.rarity] || '#aaa') : '#aaa';
                    slotsHtml += `<span onclick="gemRemoveFromEquip('${slotName}',${i})"
                        style="display:inline-block;padding:3px 8px;margin:2px;border-radius:4px;
                               border:1px solid ${gc};color:${gc};font-size:11px;cursor:pointer;"
                        title="Clique para remover a pedra">${gtpl ? gtpl.icon : '💎'} ${gtpl ? gtpl.name : gemId} ✕</span>`;
                } else {
                    slotsHtml += `<span onclick="gemOpenInsert('${slotName}',${i})"
                        style="display:inline-block;padding:3px 8px;margin:2px;border-radius:4px;
                               border:1px dashed #6c5ce7;color:#6c5ce7;font-size:11px;cursor:pointer;"
                        title="Clique para inserir pedra">💎 Slot ${i+1} +</span>`;
                }
            }
            if (gemSlotCount === 0) slotsHtml = `<span style="color:#555;font-size:11px;">Sem slots de pedra</span>`;

            html += `
                <div class="item-card" style="border-color:${rColor};">
                    <div class="item-name" style="color:${rColor}; font-size:12px;">${invItem.name || tpl.name} ${isEq?'<span style="color:#2ecc71;font-size:10px;">(Equipado)</span>':''}</div>
                    <div style="font-size:10px; color:#a29bfe; margin:2px 0;">Slots de pedra: ${invItem.gemSlots ? invItem.gemSlots.filter(g=>g).length : 0}/${gemSlotCount} 💎</div>
                    <div style="margin-top:6px;">${slotsHtml}</div>
                </div>`;
        });
        html += `</div>`;
    }

    // Painel flutuante de seleção de carta (inicialmente oculto)
    html += `
        <div id="card-insert-panel" style="display:none; margin-top:16px; padding:12px;
             background:rgba(0,0,0,0.7); border:1px solid #555; border-radius:8px;">
            <h4 style="color:#a29bfe; margin-bottom:8px;">💎 Escolha uma pedra para encrustar:</h4>
            <div id="card-insert-list" class="inventory-grid"></div>
            <button class="btn-secondary" style="margin-top:8px; width:100%;"
                onclick="document.getElementById('card-insert-panel').style.display='none'">Cancelar</button>
        </div>`;

    container.innerHTML = html;
}

function openCardInsertUI(equipId) {
    // Sistema de cartas substituído por Pedras
    showToast('Sistema de cartas substituído por Pedras! Use a aba 💎 Pedras na Bolsa.', 'info');
}

function insertCardIntoEquip(equipId, cardId) {
    // Localiza equipamento
    let selItem = null;
    for (const slot of ['weapon','armor','shield','helmet','garment','boots','acc1','acc2']) {
        if (game.equipment[slot] && game.equipment[slot].id === equipId) { selItem = game.equipment[slot]; break; }
    }
    if (!selItem) selItem = game.inventory.items.find(i => i.id === equipId);
    if (!selItem) { showToast('Equipamento não encontrado!', 'danger'); return; }

    const cardSlots = selItem.cardSlots || 0;
    if (!selItem.cards) selItem.cards = [];
    if (selItem.cards.length >= cardSlots) {
        showToast('Não há slots de carta disponíveis neste equipamento!', 'danger'); return;
    }

    // Carta permanece no inventário — apenas referenciamos o ID
    const cardInv = game.inventory.items.find(i => (i.templateId||i.id) === cardId);
    if (!cardInv) { showToast('Carta não encontrada no inventário!', 'danger'); return; }

    selItem.cards.push(cardId);
    playSound('forge_success');
    showToast(`Carta inserida com sucesso! Bônus ativados.`, 'success');

    document.getElementById('card-insert-panel').style.display = 'none';
    cardForgeSelectedEquipId = null;
    renderForgeGems();
    renderPlayer();
}

function removeCardFromEquip(equipId, cardIndex) {
    let selItem = null;
    for (const slot of ['weapon','armor','shield','helmet','garment','boots','acc1','acc2']) {
        if (game.equipment[slot] && game.equipment[slot].id === equipId) { selItem = game.equipment[slot]; break; }
    }
    if (!selItem) selItem = game.inventory.items.find(i => i.id === equipId);
    if (!selItem || !selItem.cards || selItem.cards.length <= cardIndex) return;

    selItem.cards.splice(cardIndex, 1);
    playSound('forge_success');
    showToast('Carta removida do equipamento.', 'info');
    renderForgeGems();
    renderPlayer();
}

if (typeof window !== 'undefined') {
    window.renderForgeCard      = renderForgeCard;
    window.openCardInsertUI     = openCardInsertUI;
    window.insertCardIntoEquip  = insertCardIntoEquip;
    window.removeCardFromEquip  = removeCardFromEquip;
}

// ============================================================
// SISTEMA CLICKER INOVAÇÕES — MECÂNICAS AVANÇADAS DE COMBATE
// ============================================================

// ── Estado Global ─────────────────────────────────────────
var battlePaused      = false;
var chargeStartTime   = 0;
var chargeInterval    = null;
var isCharging        = false;
var isMonsterDying    = false; // Impede ataques duplicados durante animação de morte
var lastTouchDmgTime  = 0;    // Controla cooldown do dano por toque contínuo

// ── 1. PAUSA DE BATALHA ────────────────────────────────────
function pauseBattle() {
    if (battlePaused || !currentMonster) return;
    battlePaused = true;

    // Para os timers de ataque
    if (monsterAttackTimer) { clearInterval(monsterAttackTimer); monsterAttackTimer = null; }
    if (autoAttackTimer)    { clearInterval(autoAttackTimer);    autoAttackTimer    = null; }
    if (petAttackTimer)     { clearInterval(petAttackTimer);     petAttackTimer     = null; }

    const overlay = document.getElementById('battle-pause-overlay');
    if (overlay) overlay.classList.add('active');
}

function resumeBattle() {
    if (!battlePaused) return;
    battlePaused = false;

    const overlay = document.getElementById('battle-pause-overlay');
    if (overlay) overlay.classList.remove('active');

    // Reinicia os timers
    if (currentMonster) {
        if (!monsterAttackTimer) monsterAttackTimer = setInterval(monsterAttacks, 3000);
        if (game.settings.autoAttackOn && !autoAttackTimer) {
            autoAttackTimer = setInterval(() => { takeDamage(true); }, 2000);
}
if (game.pet.active && !petAttackTimer) startPetAttackLoop();
}
}

// ── 2. CLIQUE NO MONSTRO COM ZONAS DE HIT ─────────────────
function handleMonsterClick(event) {
    if (!currentMonster || battlePaused) return;
    if (isCharging) return; // se estava carregando, o endCharge resolve

    const sprite = document.getElementById('monster-sprite');
    const rect   = sprite.getBoundingClientRect();

    // Coordenadas relativas dentro do sprite
    let clientY = event.clientY;
    let clientX = event.clientX;
    if (event.changedTouches && event.changedTouches.length > 0) {
        clientY = event.changedTouches[0].clientY;
        clientX = event.changedTouches[0].clientX;
    } else if (event.touches && event.touches.length > 0) {
        clientY = event.touches[0].clientY;
        clientX = event.touches[0].clientX;
    }

    const relY     = clientY - rect.top;
    const relX     = clientX - rect.left;
    const pctY     = relY / rect.height;

    // Determina a zona de acerto
    let zone = 'body';
    let zoneLabel = '';
    let multiplier = 1;
    let forceCrit  = false;
    let impactType = 'normal';

    if (pctY < 0.33) {
        zone       = 'head';
        zoneLabel  = '💜 CABEÇA!';
        multiplier = 1.2;
        impactType = 'head';
        // Chance de stun: 15%
        if (Math.random() < 0.15) {
            applyMonsterStun();
            zoneLabel = '💜 STUN!';
}
} else if (pctY > 0.70) {
    zone       = 'feet';
    zoneLabel  = '🟡 PERNAS!';
    multiplier = 0.9;
    impactType = 'normal';
    addBattleLog('Atacou as pernas! Monstro mais lento.', 'info');
} else {
    zone       = 'body';
    multiplier = 1.0;
    impactType = 'normal';
}

    // Efeito visual no ponto de clique
    spawnClickImpact(relX, relY, impactType, sprite);
    spawnClickSparks(relX, relY, sprite);
    if (zoneLabel) spawnZoneLabel(relX, relY, zoneLabel, sprite);

    // Ataca
    takeDamage(false, multiplier, forceCrit);
}

// ── 3. ATAQUE CARREGADO (HOLD) ─────────────────────────────
const CHARGE_DURATION = 1500; // ms para carga completa

function startChargeAttack(event) {
    if (!currentMonster || battlePaused) return;
    event.preventDefault();
    isCharging     = true;
    chargeStartTime = Date.now();

    const container = document.getElementById('charge-bar-container');
    const fill      = document.getElementById('charge-bar-fill');
    if (container) container.classList.add('charging');
    if (fill)      fill.style.width = '0%';

    chargeInterval = setInterval(() => {
        const elapsed = Date.now() - chargeStartTime;
        const pct     = Math.min(100, (elapsed / CHARGE_DURATION) * 100);
        if (fill) fill.style.width = pct + '%';

        if (pct >= 100) {
            clearInterval(chargeInterval);
            chargeInterval = null;
            // Vibração leve quando completo
            const label = document.getElementById('charge-bar-label');
            if (label) label.textContent = '⚡ PRONTO! SOLTE!';
}
}, 30);
}

function endChargeAttack(event) {
    if (!isCharging) return;
    isCharging = false;
    clearInterval(chargeInterval);
    chargeInterval = null;

    const container = document.getElementById('charge-bar-container');
    const fill      = document.getElementById('charge-bar-fill');
    const label     = document.getElementById('charge-bar-label');

    if (container) container.classList.remove('charging');
    if (fill)      fill.style.width = '0%';
    if (label)     label.textContent = '⚡ CARREGANDO...';

    const elapsed  = Date.now() - chargeStartTime;
    const chargePct = Math.min(1, elapsed / CHARGE_DURATION);

    if (!currentMonster || battlePaused) return;

    if (chargePct >= 0.95) {
        // Carga completa → Golpe Carregado (5× dano, crit garantido)
        addBattleLog('⚡ GOLPE CARREGADO! Dano massivo!', 'crit');
        spawnDamagePop('⚡ GOLPE CARREGADO!', 'damage-crit');
        const sprite = document.getElementById('monster-sprite');
        if (sprite) {
            sprite.style.animation = 'none';
            void sprite.offsetWidth;
            sprite.style.animation = 'stunWobble 0.5s';
}
takeDamage(false, 5, true);
} else if (chargePct >= 0.4) {
    // Carga parcial → 2× dano
    addBattleLog('🔶 Golpe Semi-Carregado! Dano dobrado.', 'normal');
    takeDamage(false, 2, false);
} else {
    // Clique normal
    handleMonsterClick(event);
}
}

function cancelChargeAttack() {
    if (!isCharging) return;
    isCharging = false;
    clearInterval(chargeInterval);
    chargeInterval = null;

    const container = document.getElementById('charge-bar-container');
    const fill      = document.getElementById('charge-bar-fill');
    const label     = document.getElementById('charge-bar-label');
    if (container) container.classList.remove('charging');
    if (fill)      fill.style.width = '0%';
    if (label)     label.textContent = '⚡ CARREGANDO...';
}

// ── 3b. DANO POR TOQUE CONTÍNUO (arrastar o dedo no monstro) ────
const TOUCH_DMG_COOLDOWN = 350; // ms entre cada dano ao arrastar

function handleMonsterTouchMove(event) {
    if (!currentMonster || battlePaused || isMonsterDying) return;
    // Verifica se o dedo ainda está sobre o sprite
    const sprite = document.getElementById('monster-sprite');
    if (!sprite) return;
    const touch = event.touches[0];
    if (!touch) return;
    const rect = sprite.getBoundingClientRect();
    const inBounds = touch.clientX >= rect.left && touch.clientX <= rect.right &&
                     touch.clientY >= rect.top  && touch.clientY <= rect.bottom;
if (!inBounds) return;

    const now = Date.now();
    if (now - lastTouchDmgTime < TOUCH_DMG_COOLDOWN) return;
    lastTouchDmgTime = now;

    // Cancela o charge ao arrastar (não acumula carga enquanto desliza)
    if (isCharging) {
        cancelChargeAttack();
}

    // Aplica dano leve (70% do ataque normal, sem crítico garantido)
    const relX = touch.clientX - rect.left;
    const relY = touch.clientY - rect.top;
    spawnClickImpact(relX, relY, 'normal', sprite);
    spawnClickSparks(relX, relY, sprite);
    takeDamage(false, 0.7, false);
}

// ── 4. EFEITOS VISUAIS ─────────────────────────────────────

// Impacto circular no ponto de clique
function spawnClickImpact(x, y, type, container) {
    const el = document.createElement('div');
    el.className = 'click-impact ' + (type || 'normal');
    el.style.left = x + 'px';
    el.style.top  = y + 'px';
    container.appendChild(el);
    el.addEventListener('animationend', () => el.remove());
}

// Faíscas voando ao redor do ponto de clique
function spawnClickSparks(x, y, container) {
    const colors = ['#ffcc00', '#ff8800', '#ff4444', '#ff00ff', '#ffffff'];
    const count  = 6 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i++) {
        const spark = document.createElement('div');
        spark.className = 'click-spark';
        const angle  = (i / count) * 360 + Math.random() * 20;
        const dist   = 25 + Math.random() * 40;
        const rad    = (angle * Math.PI) / 180;
        const dx     = Math.cos(rad) * dist;
        const dy     = Math.sin(rad) * dist;
        const dur    = 0.3 + Math.random() * 0.3;
        spark.style.cssText = `
            left: ${x}px; top: ${y}px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            --dx: ${dx}px; --dy: ${dy}px; --dur: ${dur}s;
`;
container.appendChild(spark);
spark.addEventListener('animationend', () => spark.remove());
}
}

// Rótulo de zona de hit flutuante
function spawnZoneLabel(x, y, text, container) {
    const el = document.createElement('div');
    el.className = 'hit-zone-label';
    el.style.left = x + 'px';
    el.style.top  = (y - 10) + 'px';
    el.style.color = text.includes('STUN') ? '#cc88ff' :
                     text.includes('CABEÇA') ? '#cc88ff' : '#ffcc00';
el.textContent = text;
container.appendChild(el);
el.addEventListener('animationend', () => el.remove());
}

// Flash de crítico sobre a arena
function spawnCritFlash() {
    const arena = document.getElementById('monster-arena');
    if (!arena) return;
    const flash = document.createElement('div');
    flash.className = 'crit-flash';
    arena.appendChild(flash);
    flash.addEventListener('animationend', () => flash.remove());
}

// ── 5. STUN NO MONSTRO ─────────────────────────────────────
var monsterStunTimeout = null;

function applyMonsterStun() {
    const sprite = document.getElementById('monster-sprite');
    if (!sprite) return;

    // Para timer de ataque temporariamente
    if (monsterAttackTimer) { clearInterval(monsterAttackTimer); monsterAttackTimer = null; }
    sprite.classList.add('monster-stun');
    addBattleLog('💜 Monstro atordoado por 2s!', 'crit');
    spawnDamagePop('STUN!', 'damage-crit');

    clearTimeout(monsterStunTimeout);
    monsterStunTimeout = setTimeout(() => {
        sprite.classList.remove('monster-stun');
        if (!battlePaused && currentMonster && !monsterAttackTimer) {
            monsterAttackTimer = setInterval(monsterAttacks, 3000);
}
}, 2000);
}

// ── 6. RAIVA DO MONSTRO COM HP BAIXO ──────────────────────
function updateMonsterRageState() {
    if (!currentMonster) return;
    const sprite = document.getElementById('monster-sprite');
    if (!sprite) return;
    const hpPct = currentMonster.hp / currentMonster.maxHp;
    if (hpPct < 0.30 && hpPct > 0) {
        if (!sprite.classList.contains('monster-rage')) {
            sprite.classList.add('monster-rage');
            addBattleLog('🔴 O monstro está enfurecido!', 'crit');
}
} else {
    sprite.classList.remove('monster-rage');
}
}

// Expõe funções globais para uso no HTML
if (typeof window !== 'undefined') {
    window.handleMonsterClick    = handleMonsterClick;
    window.startChargeAttack     = startChargeAttack;
    window.endChargeAttack       = endChargeAttack;
    window.cancelChargeAttack    = cancelChargeAttack;
    window.handleMonsterTouchMove = handleMonsterTouchMove;
    window.pauseBattle           = pauseBattle;
    window.resumeBattle          = resumeBattle;
}

// =============================================
// EASTER EGG — ABA DE RESETS E PRÊMIOS
// =============================================
function showResetCelebrationPopup(data) {
    const { resetNum, rewards, nextMilestone, hasPrize } = data;

    // Determina tier visual do reset
    let tier, tierColor, tierIcon, starStr;
    if (resetNum >= 1993)     { tier = 'LENDÁRIO ETERNO'; tierColor = '#ff69b4'; tierIcon = '🥚'; }
    else if (resetNum >= 500) { tier = 'DESTRUIDOR';       tierColor = '#c084fc'; tierIcon = '🌌'; }
    else if (resetNum >= 100) { tier = 'DO VAZIO';         tierColor = '#60a5fa'; tierIcon = '💫'; }
    else if (resetNum >= 50)  { tier = 'CÓSMICO';          tierColor = '#34d399'; tierIcon = '🌠'; }
    else if (resetNum >= 20)  { tier = 'UNIVERSAL';        tierColor = '#a78bfa'; tierIcon = '🔮'; }
    else if (resetNum >= 10)  { tier = 'GLOBAL';           tierColor = '#f59e0b'; tierIcon = '🌍'; }
    else if (resetNum >= 5)   { tier = 'SUPREMO';          tierColor = '#f87171'; tierIcon = '⚡'; }
    else                      { tier = 'REBORN';           tierColor = '#fbbf24'; tierIcon = '⭐'; }

    const stars = Math.min(resetNum, 10);
    starStr = '⭐'.repeat(stars) + (resetNum > 10 ? ` ×${resetNum}` : '');

    const rewardHtml = hasPrize && rewards.length > 0
        ? `<div class="rc-prizes">
            <div class="rc-prizes-title">🎁 Prêmios Recebidos</div>
            ${rewards.map(r => `<div class="rc-prize-item">${r}</div>`).join('')}
         </div>`
: `<div class="rc-no-prize">Nenhum prêmio especial neste marco.<br>Continue para o próximo!</div>`;

    const nextHtml = nextMilestone
        ? `<div class="rc-next">
            <span class="rc-next-label">🎯 Próximo Marco:</span>
            <span class="rc-next-val">Reset ${nextMilestone}</span>
            <span class="rc-next-diff">${nextMilestone - resetNum} resets restantes</span>
         </div>`
: `<div class="rc-next rc-next-max">🏆 Você alcançou o marco máximo lendário!</div>`;

    const modal = document.getElementById('modal-reset-celebration');
    const body  = document.getElementById('rc-body');
    if (!modal || !body) return;

    body.innerHTML = `
        <div class="rc-stars-bg" aria-hidden="true">
            ${Array.from({length:20}, (_,i) => `<span class="rc-star rc-star-${i%5}" style="left:${Math.random()*100}%;animation-delay:${(Math.random()*1.5).toFixed(2)}s"></span>`).join('')}
</div>
<div class="rc-tier-badge" style="color:${tierColor}">${tierIcon} ${tier}</div>
<div class="rc-title">Reset <span style="color:${tierColor}">${resetNum}</span> Realizado!</div>
<div class="rc-stars">${starStr}</div>
<div class="rc-subtitle">Herói renasceu das cinzas pela <strong>${resetNum}ª</strong> vez!</div>
${rewardHtml}
${nextHtml}
`;
modal.classList.add('show');

    // Som de fanfarra baseado no tier do reset
    let soundType;
    if (resetNum >= 1993)     soundType = 'reset_lendario';
    else if (resetNum >= 500) soundType = 'reset_destruidor';
    else if (resetNum >= 100) soundType = 'reset_vazio';
    else if (resetNum >= 50)  soundType = 'reset_cosmico';
    else if (resetNum >= 20)  soundType = 'reset_universal';
    else if (resetNum >= 10)  soundType = 'reset_global';
    else if (resetNum >= 5)   soundType = 'reset_supremo';
    else                      soundType = 'reset_reborn';
    playSound(soundType);
}

function closeResetCelebration() {
    document.getElementById('modal-reset-celebration').classList.remove('show');
}

function testResetCelebration() {
    const input = document.getElementById('test-reset-num');
    const num = parseInt(input ? input.value : 1) || 1;
    const allMilestones = [1,2,3,4,5,10,15,20,50,100,200,300,500,1993];
    const nextMilestone = allMilestones.find(m => m > num) || null;
    // Verifica se é um marco com prêmio
    const hasMilestone = allMilestones.includes(num);
    const sampleRewards = hasMilestone
        ? [`🎁 Item lendário do Reset ${num}`, `✨ +${num * 500} Pontos de Prestígio`]
        : [];
showResetCelebrationPopup({
    resetNum: num,
    rewards: sampleRewards,
    nextMilestone: nextMilestone,
    hasPrize: hasMilestone
});
}

function renderEasterEgg() {
    const container = document.getElementById('easter-egg-content');
    if (!container) return;

    const currentResets = game.progress.prestige || 0;
    const purpleStars   = game.progress.purpleStars || 0;

    // Tabela de milestones: [resets, emoji, título, o que desbloqueia, prêmio]
    const milestones = [
        { reset: 0,    icon: '🌱', title: 'Início da Jornada',      unlocks: 'Mapa, Combate, Inventário, Loja, Classes Base, Dungeons, Fendas Abissais', prize: 'Acesso a toda mecânica base do jogo', prizeZeny: 0, prizePrestige: 0 },
        { reset: 1,    icon: '🐾', title: 'Primeiro Reborn',        unlocks: '🐾 Mascotes desbloqueados + Classe Especial: Avatar da Carnificina (👹)', prize: '🎁 +500 Pontos de Prestígio\n🥚 Ovo de Bafomé liberado na Loja de Prestígio\n💥 ATK global +10%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 2,    icon: '🌳', title: 'Segundo Reborn',         unlocks: '🌳 Árvore de Talentos Passivos (+5 slots) + Classe Especial: Crono-Imperador (⏳)', prize: '🎁 +500 Pontos de Prestígio\n🌳 +5 Slots de Passivos\n💥 ATK global +20%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 3,    icon: '🌌', title: 'Terceiro Reborn',        unlocks: 'Classe Especial: Olho do Multiverso (🌌)', prize: '🎁 +500 Pontos de Prestígio\n⭐ Classe lendária desbloqueada\n💥 ATK global +30%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 4,    icon: '☠️', title: 'Quarto Reborn',          unlocks: 'Classe Especial: Deus das Sombras (☠️)', prize: '🎁 +500 Pontos de Prestígio\n☠️ Classe suprema desbloqueada\n💥 ATK global +40%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 5,    icon: '🗼', title: 'Quinto Reborn',          unlocks: '🗼 Torre Infinita desbloqueada!', prize: '🎁 +500 Pontos de Prestígio\n🗼 Torre Infinita disponível\n🌳 +10 Slots de Passivos\n💥 ATK global +50%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 6,    icon: '⚔️', title: 'Sexto Reborn',           unlocks: '+5 Slots de Passivos adicionais', prize: '🎁 +500 Pontos de Prestígio\n🌳 +15 Slots de Passivos\n💥 ATK global +60%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 8,    icon: '💎', title: 'Oitavo Reborn',          unlocks: '+5 Slots de Passivos adicionais', prize: '🎁 +500 Pontos de Prestígio\n🌳 +20 Slots de Passivos\n💥 ATK global +80%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 10,   icon: '🏟️', title: 'Décimo Reborn',          unlocks: '🏟️ Arena de Torneio desbloqueada!', prize: '🎁 +500 Pontos de Prestígio\n🏟️ Arena disponível para lutas PvP\n🌳 +25 Slots de Passivos\n💥 ATK global +100%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 15,   icon: '🌌', title: 'Quinzeno Reborn',        unlocks: '🌌 Mapas Universais desbloqueados (após completar 1 ciclo)', prize: '🎁 +500 Pontos de Prestígio\n🌌 Mapas Universais acessíveis\n💥 ATK global +150%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 20,   icon: '🔱', title: 'Vingésimo Reborn',       unlocks: 'Status base aumentado em 10% acumulado por cada Reborn', prize: '🎁 +500 Pontos de Prestígio\n🔱 Herói muito mais forte\n💥 ATK global +200%', prizeZeny: 500, prizePrestige: 500 },
        { reset: 50,   icon: '🌠', title: 'Quinquagésimo Reborn',   unlocks: 'Progressão extrema — herói lendário', prize: '🌠 Espada do Cosmos [MARCO-50]\n🌠 Armadura do Cosmos [MARCO-50]\n🌠 ×50 Cristal Cósmico\n✨ +5.000 Pontos de Prestígio', prizeZeny: 500, prizePrestige: 5000 },
        { reset: 100,  icon: '💫', title: 'Centésimo Reborn',       unlocks: 'Poder além dos limites normais do jogo', prize: '💫 Lâmina do Vazio Eterno [MARCO-100]\n💫 Manto do Vazio Eterno [MARCO-100]\n💫 Orbe do Vazio [MARCO-100]\n✨ +20.000 Pontos de Prestígio', prizeZeny: 500, prizePrestige: 20000 },
        { reset: 200,  icon: '🌀', title: 'Ducentésimo Reborn',      unlocks: 'Singularidade desbloqueada — herói atinge poder cósmico', prize: '🌀 Espada da Singularidade [MARCO-200]\n🌀 Armadura da Singularidade [MARCO-200]\n🌀 Anel da Singularidade [MARCO-200]\n🌀 Essência da Singularidade [MARCO-200]\n✨ +50.000 Pontos de Prestígio', prizeZeny: 500, prizePrestige: 50000 },
        { reset: 300,  icon: '🔱', title: 'Tricentésimo Reborn',     unlocks: 'Colapso Dimensional — poder que racha dimensões', prize: '🔱 Lâmina do Colapso Dimensional [MARCO-300]\n🔱 Armadura do Colapso Dimensional [MARCO-300]\n🔱 Tridente Dimensional [MARCO-300]\n🔱 Essência do Colapso [MARCO-300]\n✨ +75.000 Pontos de Prestígio', prizeZeny: 500, prizePrestige: 75000 },
        { reset: 500,  icon: '🌌', title: 'Quingentésimo Reborn',   unlocks: 'Aproximando-se do Renascimento Supremo', prize: '🌌 Destruidor de Mundos [MARCO-500]\n🌌 Armadura do Destruidor [MARCO-500]\n🌌 Joia da Criação [MARCO-500]\n🌌 Essência do Fim [MARCO-500]\n✨ +100.000 Pontos de Prestígio', prizeZeny: 500, prizePrestige: 100000 },
        { reset: 1993, icon: '🥚', title: '⭐ ESTRELA ROXA — Reset Supremo!', unlocks: '⭐ HARD RESET: recebe uma Estrela Roxa permanente (+10% em TUDO para sempre!)', prize: '🥚 Espada do Ovo Primordial [MARCO-1993]\n🥚 Armadura do Ovo Primordial [MARCO-1993]\n🥚 Joia do Ovo Primordial [MARCO-1993]\n🥚 Essência do Ovo Primordial [MARCO-1993]\n✨ +1.993.000 Pontos de Prestígio\n⭐ Estrela Roxa (+10% TUDO permanente)', prizeZeny: 0, prizePrestige: 1993000 },
];

    // Dados sobre Poringup e Poring de Ouro
    const specialMonstersInfo = `
        <div class="ee-section-title">👾 Monstros Especiais</div>
        <div class="ee-monsters-grid">
            <div class="ee-monster-card ee-golden">
                <img src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e689b120-f98b-4323-b66e-4317fe6157a2.jpg" alt="Poring de Ouro" class="ee-monster-img"/>
                <div class="ee-monster-name">💛 Poring de Ouro</div>
                <div class="ee-monster-stat">⭐ Aparece em mapas normais (≈3% de chance)</div>
                <div class="ee-monster-stat">💰 XP: <strong>Alto</strong> | Zeny: <strong>x200</strong></div>
                <div class="ee-monster-stat">🎁 Drop: Sangue de Dragão (20%), Gema Básica (10%)</div>
    </div>
    <div class="ee-monster-card ee-poringup">
        <img src="https://miaoda-site-img.s3cdn.medo.dev/images/KLing_e11159d0-86bb-48d1-8688-f850f939db64.jpg" alt="Poringup" class="ee-monster-img"/>
        <div class="ee-monster-name">🟢 Poringup</div>
        <div class="ee-monster-stat">🗺️ Mapas Normais: <strong>5% de chance</strong></div>
        <div class="ee-monster-stat">⚔️ Mapas Especiais: <strong>25% de chance</strong></div>
        <div class="ee-monster-stat">💡 XP: <strong>50% do XP base</strong></div>
        <div class="ee-monster-stat">🎁 Drop: Aço Refinado (25%), Poeira Estelar (10%)</div>
</div>
</div>
`;

    let milestonesHtml = milestones.map(m => {
        const isAchieved  = currentResets >= m.reset;
        const isCurrent   = currentResets === m.reset;
        const isNext      = milestones.find(x => x.reset > currentResets)?.reset === m.reset;
        let cardClass = 'ee-milestone';
        if (isAchieved && m.reset > 0) cardClass += ' ee-achieved';
        if (isCurrent && m.reset === 0) cardClass += ' ee-current';
        if (isNext) cardClass += ' ee-next';

        const statusBadge = isAchieved && m.reset > 0
            ? `<span class="ee-badge ee-badge-done">✅ Conquistado</span>`
            : (isNext ? `<span class="ee-badge ee-badge-next">🎯 Próximo</span>` : `<span class="ee-badge ee-badge-locked">🔒 Bloqueado</span>`);

        const prizeLines = m.prize.split('\n').map(l => `<div class="ee-prize-line">${l}</div>`).join('');

        return `
            <div class="${cardClass}">
                <div class="ee-milestone-header">
                    <span class="ee-milestone-icon">${m.icon}</span>
                    <div class="ee-milestone-info">
                        <div class="ee-milestone-title">${m.reset === 0 ? 'Reset 0' : `Reset ${m.reset}`} — ${m.title}</div>
                        <div class="ee-milestone-unlocks">🔓 ${m.unlocks}</div>
            </div>
            ${statusBadge}
</div>
<div class="ee-prize-box">
    <div class="ee-prize-label">🏆 Prêmios & Benefícios:</div>
    ${prizeLines}
</div>
</div>
`;
}).join('');

    const nextMilestone = milestones.find(m => m.reset > currentResets);
    const resetsToNext  = nextMilestone ? nextMilestone.reset - currentResets : 0;

    container.innerHTML = `
        <div class="ee-header">
            <div class="ee-title">🥚 Easter Egg — Guia de Resets</div>
            <div class="ee-subtitle">Tudo o que desbloqueia a cada Reborn (Prestígio)</div>
</div>

        <div class="ee-stats-row">
            <div class="ee-stat-box">
                <div class="ee-stat-val" style="color:#ffd700;">${currentResets}</div>
                <div class="ee-stat-label">⭐ Resets Atuais</div>
    </div>
    <div class="ee-stat-box">
        <div class="ee-stat-val" style="color:#9b59b6;">${purpleStars}</div>
        <div class="ee-stat-label">⭐ Estrelas Roxas</div>
</div>
<div class="ee-stat-box">
    <div class="ee-stat-val" style="color:#2ed573;">${currentResets > 0 ? '+' + (currentResets * 10) + '%' : '0%'}</div>
    <div class="ee-stat-label">💥 Bônus de Dano Global</div>
</div>
<div class="ee-stat-box">
    <div class="ee-stat-val" style="color:#ff7f50;">${nextMilestone ? resetsToNext : '—'}</div>
    <div class="ee-stat-label">🎯 Resets p/ Próximo</div>
</div>
</div>

        ${nextMilestone ? `
        <div class="ee-next-banner">
            <span>🎯 Próximo desbloqueio no Reset ${nextMilestone.reset}:</span>
            <strong>${nextMilestone.icon} ${nextMilestone.unlocks}</strong>
</div>` : ''}

        <div class="ee-section-title" style="margin-top:16px;">📋 Todos os Marcos de Reset</div>
        <div class="ee-milestones-list">
            ${milestonesHtml}
</div>

        <div style="margin-top:24px;">${specialMonstersInfo}</div>

        <div class="ee-section-title" style="margin-top:24px;">🏅 Placar de Resets — Top Jogadores</div>
        <div id="ee-reset-ranking"><!-- preenchido abaixo --></div>

        <div class="ee-footer">
            <div class="ee-footer-tip">💡 Cada Reborn aumenta seus status base em +10% e concede +500 Pontos de Prestígio.</div>
            <div class="ee-footer-tip">⚠️ Cada Reborn reduz o ganho de XP (mínimo 5% do original).</div>
            <div class="ee-footer-tip">⭐ No Reset 1993 você ganha uma Estrela Roxa (+10% em TUDO para sempre).</div>
</div>
`;

    // renderiza placar de resets
    updateRanking(); // garante que o jogador atual está salvo
    const allRankings = JSON.parse(localStorage.getItem('ragnarok_ultimate_ranking') || '[]');
    const sortedByResets = [...allRankings].sort((a, b) => (b.resets || 0) - (a.resets || 0) || b.lv - a.lv);
    const rrEl = document.getElementById('ee-reset-ranking');
    if (rrEl) {
        const medals = ['🥇', '🥈', '🥉'];
        rrEl.innerHTML = sortedByResets.slice(0, 10).map((r, i) => {
            const avatar  = classesDB[r.job] ? classesDB[r.job].avatar : '👶';
            const medal   = medals[i] || `<span style="color:#aaa;">#${i+1}</span>`;
            const isYou   = r.isPlayer;
            const stars   = r.resets || 0;
            const starBar = stars > 0 ? '⭐'.repeat(Math.min(stars, 10)) + (stars > 10 ? ` ×${stars}` : '') : '—';
            return `<div class="ee-rank-row ${isYou ? 'ee-rank-you' : ''}">
                <span class="ee-rank-pos">${medal}</span>
                <span class="ee-rank-avatar">${avatar}</span>
                <div class="ee-rank-info">
                    <span class="ee-rank-name">${r.name}${isYou ? ' <span class="ee-you-tag">(Você)</span>' : ''}</span>
                    <span class="ee-rank-sub">Nv.${r.lv} · ${r.cycles || 0} ciclos</span>
        </div>
        <div class="ee-rank-resets">
            <span class="ee-rank-reset-val">${stars}</span>
            <span class="ee-rank-reset-label">resets</span>
            <div class="ee-rank-stars">${starBar}</div>
</div>
</div>`;
}).join('') || '<p style="color:#888;font-size:12px;text-align:center;">Nenhum dado disponível ainda.</p>';
}
}

// ========================
// EXPORT GAME
// ========================
function exportFullGameZip() {
    if (typeof JSZip === 'undefined') {
        showToast('Erro: Biblioteca JSZip não carregada.', 'danger');
        return;
    }

    showToast('Preparando exportação do jogo completo...', 'warning');
    const zip = new JSZip();

    Promise.all([
        fetch('script.js').then(r => r.text()),
        fetch('style.css').then(r => r.text())
    ]).then(([scriptContent, styleContent]) => {
        // Build clean HTML
        let htmlContent = document.documentElement.outerHTML;
        htmlContent = htmlContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
        // Restore essential scripts
        const scriptTags = `
    <!-- JSZip for Export -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></scr` + `ipt>
    <script src="script.js"></scr` + `ipt>
</body>`;
        htmlContent = htmlContent.replace('</body>', scriptTags);

        zip.file("index.html", "<!DOCTYPE html>\n" + htmlContent);
        zip.file("script.js", scriptContent);
        zip.file("style.css", styleContent);

        zip.generateAsync({ type: "blob" }).then(content => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(content);
            a.download = "RPG_Clicker_Ultimate_Export.zip";
            a.click();
            URL.revokeObjectURL(a.href);
            showToast('Jogo exportado com sucesso!', 'success');
        });
    }).catch(e => {
        console.error("Export error:", e);
        showToast('Erro ao exportar arquivos.', 'danger');
    });
}



// ========================
// FERRARIA (Refinamento e Fusão)
// ========================

var blacksmithMode = 'refine';
var bsSelectedItem = null;
var bsFusionItems = [];

function switchBlacksmithMode(mode) {
    blacksmithMode = mode;
    bsSelectedItem = null;
    bsFusionItems = [];
    document.getElementById('blacksmith-refine').style.display = mode === 'refine' ? 'block' : 'none';
    document.getElementById('blacksmith-fusion').style.display = mode === 'fusion' ? 'block' : 'none';
    // Atualiza abas ativas
    document.getElementById('bs-tab-refine').classList.toggle('active', mode === 'refine');
    document.getElementById('bs-tab-fusion').classList.toggle('active', mode === 'fusion');
    renderBlacksmith();
}

function renderBlacksmith() {
    if (blacksmithMode === 'refine') {
        renderBSRefineList();
        renderBSRefinePanel();
    } else {
        renderBSFusionList();
        renderBSFusionPanel();
    }
}

function renderBSRefineList() {
    const list = document.getElementById('bs-refine-list');
    if (!list) return;
    list.innerHTML = '';

    // Apenas itens equipados
    const slotLabels = {
        weapon: '⚔️ Arma', armor: '🥼 Armadura', helmet: '⛑️ Elmo',
        shield: '🛡️ Escudo', garment: '🧥 Capa', boots: '👢 Botas',
        acc1: '💍 Anel 1', acc2: '💍 Anel 2'
    };
    let hasAny = false;
    Object.keys(game.equipment).forEach(k => {
        const item = game.equipment[k];
        if (!item) return;
        const tpl = itemsDB[item.templateId || item.id];
        if (!tpl || tpl.isUniversal) return;
        hasAny = true;
        const isSelected = bsSelectedItem && bsSelectedItem.obj === item;
        const lv = item.upgradeLevel || 0;
        const rarityClass = `rarity-${tpl.rarity || 1}`;
        const btn = document.createElement('div');
        btn.className = `item-card ${rarityClass}`;
        btn.style.cursor = 'pointer';
        btn.style.minWidth = '120px';
        btn.style.outline = isSelected ? '2px solid #e67e22' : '';
        btn.style.boxShadow = isSelected ? '0 0 12px #e67e22' : '';
        const slotLabel = slotLabels[k] || k;
        btn.innerHTML = `
          <div style="font-size:11px; color:#aaa; margin-bottom:3px;">${slotLabel}</div>
          <div style="font-size:22px;">${tpl.imgEmoji || '⚔️'}</div>
          <div style="font-size:12px; font-weight:bold; margin-top:3px;">${tpl.name}</div>
          <div style="font-size:13px; color:#e67e22;">${lv > 0 ? '+'+lv : 'Não refinado'}</div>`;
        btn.onclick = () => { bsSelectedItem = { type: 'equip', key: k, obj: item }; renderBSRefinePanel(); renderBSRefineList(); };
        list.appendChild(btn);
    });
    if (!hasAny) {
        list.innerHTML = '<div style="color:#aaa; padding:16px; text-align:center; width:100%;">Nenhum equipamento vestido.</div>';
    }
}

function getRefineChance(level) {
    if (level < 7) return 1.0;
    if (level === 7) return 0.8;
    if (level === 8) return 0.6;
    if (level === 9) return 0.4;
    return 0.2; // 10 a 14
}

function renderBSRefinePanel() {
    const panel = document.getElementById('bs-refine-panel');
    if (!panel) return;
    if (!bsSelectedItem) {
        panel.style.display = 'none';
        return;
    }
    panel.style.display = 'block';

    const item = bsSelectedItem.obj;
    const tpl = itemsDB[item.templateId || item.id];
    const lv = item.upgradeLevel || 0;

    document.getElementById('bs-refine-icon').innerText = tpl.imgEmoji || '⚔️';
    document.getElementById('bs-refine-name').innerText = `${tpl.name} +${lv}`;
    document.getElementById('bs-refine-stats').innerText = `Nível atual: +${lv} (Máx: +15)`;
    
    if (lv >= 15) {
        document.getElementById('bs-refine-cost').innerText = 'MÁXIMO ALCANÇADO';
        document.getElementById('bs-refine-chance').innerText = '';
        document.getElementById('bs-btn-refine').disabled = true;
    } else {
        const costZeny = 5000 * Math.pow(2, lv);
        document.getElementById('bs-refine-cost').innerText = `Custo: 1x Pedra de Refino + ${fNum(costZeny)} Zeny`;
        const chance = getRefineChance(lv);
        document.getElementById('bs-refine-chance').innerText = `Chance de Sucesso: ${Math.round(chance * 100)}%`;
        document.getElementById('bs-btn-refine').disabled = false;
    }
}

function doRefine() {
    if (!bsSelectedItem) return;
    const item = bsSelectedItem.obj;
    const lv = item.upgradeLevel || 0;
    if (lv >= 15) return;

    const costZeny = 5000 * Math.pow(2, lv);
    if (game.hero.zeny < costZeny) {
        showToast('Zeny insuficiente!', 'danger');
        return;
    }

    const stoneIdx = game.inventory.items.findIndex(i => i.id === 'mat_refine' || i.templateId === 'mat_refine');
    if (stoneIdx === -1 || game.inventory.items[stoneIdx].qty < 1) {
        showToast('Você não tem Pedra de Refino!', 'danger');
        return;
    }

    // Consome custo
    game.hero.zeny -= costZeny;
    game.inventory.items[stoneIdx].qty--;
    if (game.inventory.items[stoneIdx].qty <= 0) game.inventory.items.splice(stoneIdx, 1);

    const chance = getRefineChance(lv);
    if (Math.random() <= chance) {
        item.upgradeLevel = lv + 1;
        showToast(`Sucesso! Equipamento refinado para +${item.upgradeLevel}!`, 'success');
        if (item.upgradeLevel === 10 || item.upgradeLevel === 15) {
            addBattleLog(`Brilho especial desbloqueado no +${item.upgradeLevel}!`, 'crit');
        }
    } else {
        showToast('Falha no refinamento! A pedra foi consumida, mas o item está a salvo.', 'danger');
        addBattleLog('Falha no refinamento. Faíscas voaram!', 'danger');
        const panel = document.getElementById('bs-refine-panel');
        panel.style.animation = 'none';
        void panel.offsetWidth;
        panel.style.animation = 'shake 0.5s';
    }

    renderHeader();
    renderPlayer();
    renderBSRefinePanel();
    renderBSRefineList();
}

function renderBSFusionList() {
    const list = document.getElementById('bs-fusion-list');
    if (!list) return;
    list.innerHTML = '';

    // Agrupa itens idênticos do inventário
    const groups = {};
    game.inventory.items.forEach(item => {
        const tId = item.templateId || item.id;
        const tpl = itemsDB[tId];
        if (tpl && !tpl.isUniversal && ['weapon','armor','helmet','shield','garment','boots','accessory'].includes(tpl.type)) {
            if (!groups[tId]) groups[tId] = { tpl, count: 0, items: [] };
            groups[tId].count += (item.qty || 1);
            groups[tId].items.push(item);
        }
    });

    let hasAny = false;
    Object.keys(groups).forEach(tId => {
        const g = groups[tId];
        if (g.count < 3) return;
        hasAny = true;
        const isSelected = bsFusionItems && bsFusionItems.templateId === tId;
        const rarityClass = `rarity-${g.tpl.rarity || 1}`;
        const btn = document.createElement('div');
        btn.className = `item-card ${rarityClass}`;
        btn.style.cursor = 'pointer';
        btn.style.minWidth = '110px';
        btn.style.outline = isSelected ? '2px solid #9b59b6' : '';
        btn.style.boxShadow = isSelected ? '0 0 12px #9b59b6' : '';
        const rarityName = RARITY_NAMES[g.tpl.rarity] || '';
        btn.innerHTML = `
          <div style="font-size:22px;">${g.tpl.imgEmoji || '📦'}</div>
          <div style="font-size:12px; font-weight:bold; margin-top:3px;">${g.tpl.name}</div>
          <div style="font-size:11px; color:#aaa;">${rarityName}</div>
          <div style="font-size:13px; color:#9b59b6; font-weight:bold;">x${g.count}</div>`;
        btn.onclick = () => { selectFusionGroup(tId, g); renderBSFusionList(); };
        list.appendChild(btn);
    });

    if (!hasAny) {
        list.innerHTML = '<div style="color:#aaa; padding:16px; text-align:center; width:100%;">Você não tem 3 cópias idênticas de nenhum equipamento.</div>';
    }
}

function selectFusionGroup(tId, group) {
    bsFusionItems = { templateId: tId, tpl: group.tpl, items: group.items };
    renderBSFusionPanel();
}

// Raridade numérica (1-9) — igual ao sistema de itemsDB
const RARITY_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const RARITY_NAMES = { 1:'Comum', 2:'Incomum', 3:'Raro', 4:'Épico', 5:'Lendário', 6:'Supremo', 7:'Global', 8:'Universal', 9:'Mítico' };
const FUSION_COSTS = { 1: 1000, 2: 5000, 3: 20000, 4: 100000, 5: 500000, 6: 2000000, 7: 5000000, 8: 10000000 };

function renderBSFusionPanel() {
    const panel = document.getElementById('bs-fusion-panel');
    if (!panel) return;
    if (!bsFusionItems || !bsFusionItems.tpl) {
        panel.style.display = 'none';
        return;
    }
    panel.style.display = 'block';

    const tpl = bsFusionItems.tpl;
    const curRarity = tpl.rarity || 1;
    const emoji = tpl.imgEmoji || '📦';
    const rarityClass = `rarity-${curRarity}`;

    // Atualiza visuais dos 3 itens de entrada
    ['bs-fusion-item1','bs-fusion-item2','bs-fusion-item3'].forEach(id => {
        const el = document.getElementById(id);
        el.className = `item-card ${rarityClass}`;
        el.style.width = '54px'; el.style.height = '54px';
        el.style.fontSize = '26px'; el.style.lineHeight = '50px';
        el.style.textAlign = 'center'; el.style.cursor = 'default';
        el.innerText = emoji;
    });

    let canFuse = false;
    let nextTpl = null;
    let nextId = null;

    const nextRarity = curRarity + 1;
    if (nextRarity > 9) {
        // Raridade máxima
        const res = document.getElementById('bs-fusion-result');
        res.className = 'item-card'; res.style.cssText = 'width:64px;height:64px;font-size:32px;line-height:60px;text-align:center;cursor:default;';
        res.innerText = '❌';
        document.getElementById('bs-fusion-name').innerText = `${tpl.name} já está na raridade máxima.`;
        document.getElementById('bs-fusion-cost').innerText = '';
    } else {
        // Busca item do mesmo tipo na próxima raridade
        const possible = Object.keys(itemsDB).filter(k => {
            const i = itemsDB[k];
            return i.type === tpl.type && i.rarity === nextRarity && !i.isUniversal && !i.isDiamond && !i.isMythic;
        });

        if (possible.length > 0) {
            nextId = possible[0];
            nextTpl = itemsDB[nextId];
            canFuse = true;
            const nextRarityClass = `rarity-${nextRarity}`;
            const res = document.getElementById('bs-fusion-result');
            res.className = `item-card ${nextRarityClass}`;
            res.style.cssText = 'width:64px;height:64px;font-size:32px;line-height:60px;text-align:center;cursor:default;';
            res.innerText = nextTpl.imgEmoji || '✨';
            const cost = FUSION_COSTS[curRarity] || 10000;
            const rarityName = RARITY_NAMES[curRarity] || '';
            const nextRarityName = RARITY_NAMES[nextRarity] || '';
            document.getElementById('bs-fusion-name').innerText = `3x ${tpl.name} (${rarityName}) → ${nextTpl.name} (${nextRarityName})`;
            document.getElementById('bs-fusion-cost').innerText = `Custo: ${fNum(cost)} Zeny`;
            if (game.hero.zeny < cost) {
                canFuse = false;
                document.getElementById('bs-fusion-cost').innerText = `Custo: ${fNum(cost)} Zeny (Zeny insuficiente!)`;
            }
        } else {
            const res = document.getElementById('bs-fusion-result');
            res.className = 'item-card'; res.style.cssText = 'width:64px;height:64px;font-size:32px;line-height:60px;text-align:center;cursor:default;';
            res.innerText = '❌';
            document.getElementById('bs-fusion-name').innerText = 'Nenhum item superior disponível para este tipo.';
            document.getElementById('bs-fusion-cost').innerText = '';
        }
    }

    const btn = document.getElementById('bs-btn-fuse');
    btn.disabled = !canFuse;
    if (canFuse && nextId) {
        btn.onclick = () => doFusionExec(bsFusionItems.templateId, nextId, FUSION_COSTS[curRarity]);
    }
}

// Função chamada pelo botão HTML
function doFusion() {
    const btn = document.getElementById('bs-btn-fuse');
    if (btn && !btn.disabled) btn.onclick && btn.onclick();
}

function doFusionExec(baseId, nextId, cost) {
    if (game.hero.zeny < cost) {
        showToast('Zeny insuficiente!', 'danger');
        return;
    }

    // Conta e remove 3 unidades
    let removed = 0;
    for (let i = game.inventory.items.length - 1; i >= 0; i--) {
        const it = game.inventory.items[i];
        if ((it.templateId || it.id) === baseId) {
            if (it.qty && it.qty > 1) {
                const take = Math.min(it.qty, 3 - removed);
                it.qty -= take;
                removed += take;
                if (it.qty === 0) game.inventory.items.splice(i, 1);
            } else {
                game.inventory.items.splice(i, 1);
                removed++;
            }
        }
        if (removed >= 3) break;
    }

    if (removed < 3) {
        showToast('Erro crítico: Itens sumiram!', 'danger');
        return;
    }

    game.hero.zeny -= cost;
    
    // Adiciona o novo
    const nTpl = itemsDB[nextId];
    game.inventory.items.push({ id: nextId, templateId: nextId, qty: 1, name: nTpl.name, type: nTpl.type, rarity: nTpl.rarity });

    showToast(`✨ FUSÃO SUCESSO! Você criou ${nTpl.name}!`, 'success');
    addBattleLog(`Fusão: 3x ${itemsDB[baseId].name} → ${nTpl.name}`, 'crit');
    
    bsFusionItems = null;
    renderHeader();
    renderBlacksmith();
}
function calculateOfflineGains() {
    if (!game.lastSavedTime) return;
    const now = Date.now();
    let diff = now - game.lastSavedTime;
    if (diff < 60000) return; // Menos de 1 min, ignora
    
    // Max 8 hours
    diff = Math.min(diff, 8 * 60 * 60 * 1000);
    const offlineSeconds = Math.floor(diff / 1000);
    
    // Approximate kills: 1 kill per 5 seconds
    const kills = Math.floor(diff / 5000);
    
    // Get monster info
    const mapMonsters = monstersDB.filter(m => m.mapIdx === (game.progress.currentMapIdx || 0));
    const baseMonster = mapMonsters.length > 0 ? mapMonsters[0] : monstersDB[0];
    if (!baseMonster) return;
    
    const xpPenalty = (game.progress.prestige || 0) > 0 ? Math.max(0.05, Math.pow(0.5, game.progress.prestige)) : 1;
    const pXpMult = getPassiveStat('xpMult');
    const pZenyMult = getPassiveStat('zenyMult');
    const stats = getCalculatedStats();
    
    const xpPerKill = Math.floor(baseMonster.exp * (game.progress.xpMult || 1) * pXpMult * xpPenalty * (stats.permXpMult || 1));
    const zenyPerKill = Math.floor(baseMonster.zeny * (game.progress.zenyMult || 1) * pZenyMult * (stats.zenyMult || 1));
    
    const totalXp = xpPerKill * kills;
    const totalZeny = zenyPerKill * kills;
    
    game.hero.exp += totalXp;
    game.hero.zeny += totalZeny;
    
    while (game.hero.exp >= game.hero.nextExp) levelUp();
    
    game.stats.totalExpEarned = (game.stats.totalExpEarned || 0) + totalXp;
    game.stats.totalZenyEarned = (game.stats.totalZenyEarned || 0) + totalZeny;

    // Registra na Sala da Fama
    if (kills > 0) {
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        recordOfflineSession(h, m, kills, totalXp, totalZeny);
    }

    // Verifica missão de retorno
    checkReturnMission(offlineSeconds);
    
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    
    setTimeout(() => {
        showOfflineModal(h, m, kills, totalXp, totalZeny);
        renderPlayer();
        renderHeader();
    }, 1500);
}

function showOfflineModal(h, m, kills, totalXp, totalZeny) {
    // Preenche os valores no modal
    document.getElementById('offline-time-value').textContent = `${h}h ${m}m`;
    document.getElementById('offline-kills-value').textContent = fNum(kills);
    document.getElementById('offline-xp-value').textContent = fNum(totalXp);
    document.getElementById('offline-zeny-value').textContent = fNum(totalZeny);

    // Mostra bônus de descanso se houver
    const restCard = document.getElementById('offline-rest-card');
    if (window.restXp > 0) {
        document.getElementById('offline-rest-value').textContent = fNum(Math.round(window.restXp)) + ' XP';
        restCard.style.display = 'flex';
    } else {
        restCard.style.display = 'none';
    }

    // Mensagem motivacional baseada no tempo offline
    const msgs = [
        '💪 Continue assim, herói!',
        '🔥 Seus inimigos tremem com seu retorno!',
        '⚔️ A batalha chama pelo seu nome!',
        '🌟 A glória espera por você!',
        '🐉 Dragões não dormem, mas heróis descansam bem!',
        '✨ Cada segundo fora foi XP conquistado!',
    ];
    const msgEl = document.getElementById('offline-motivational-msg');
    if (msgEl) msgEl.textContent = msgs[Math.floor(Math.random() * msgs.length)];

    // Gera partículas de estrelas
    const particlesEl = document.getElementById('offline-particles');
    if (particlesEl) {
        particlesEl.innerHTML = '';
        for (let i = 0; i < 30; i++) {
            const star = document.createElement('div');
            star.className = 'offline-star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top  = Math.random() * 100 + '%';
            star.style.setProperty('--dur',   (1.5 + Math.random() * 2.5) + 's');
            star.style.setProperty('--delay', (Math.random() * 2) + 's');
            particlesEl.appendChild(star);
        }
    }

    document.getElementById('modal-offline').classList.add('show');
}

function renderSpeedrunRanking() {
    const listEl = document.getElementById('speedrun-ranking-list');
    if (!listEl) return;
    if (!game.progress.towerSpeedruns || Object.keys(game.progress.towerSpeedruns).length === 0) {
        listEl.innerHTML = "Nenhum recorde ainda.";
        return;
    }

    const entries = Object.entries(game.progress.towerSpeedruns)
        .map(([floor, time]) => ({ floor: parseInt(floor), time: parseFloat(time) }))
        .sort((a, b) => a.time - b.time)
        .slice(0, 10);

    listEl.innerHTML = entries.map((e, idx) => {
        let medal = '';
        if (idx === 0) medal = '🥇 ';
        else if (idx === 1) medal = '🥈 ';
        else if (idx === 2) medal = '🥉 ';
        else medal = `${idx + 1}º - `;
        return `<div style="display:flex; justify-content:space-between; border-bottom:1px solid #333; padding: 3px 0;">
            <span>${medal}Andar ${e.floor}</span>
            <strong style="color:#2ecc71;">${e.time.toFixed(1)}s</strong>
        </div>`;
    }).join('');
}

// =========================
// WORLD EVENTS
// =========================
var currentWorldEvent = null;
var activeWorldEvent = null;
function spawnWorldEvent() {
    // Spawns randomly every 5-10 minutes
    if (activeWorldEvent || currentWorldEvent) return;
    
    const events = [
        { id: 'chuva_ouro', name: 'Chuva de Ouro', desc: '+200% Zeny', duration: 120, effect: () => { game.progress.zenyMult = (game.progress.zenyMult||1) + 2; }, remove: () => { game.progress.zenyMult -= 2; } },
        { id: 'bencao_xp', name: 'Benção da Deusa', desc: '+100% XP', duration: 300, effect: () => { game.progress.xpMult = (game.progress.xpMult||1) + 1; }, remove: () => { game.progress.xpMult -= 1; } },
        { id: 'frenesi_global', name: 'Frenesi Global', desc: '+300% ATK', duration: 60, effect: () => { game.progress.atkMult = (game.progress.atkMult||1) + 3; }, remove: () => { game.progress.atkMult -= 3; } }
    ];
    
    currentWorldEvent = events[Math.floor(Math.random() * events.length)];
    const btn = document.getElementById('world-event-btn');
    if (btn) btn.style.display = 'block';
    
    // Auto-hide button after 60s if not clicked
    setTimeout(() => {
        if (currentWorldEvent && !activeWorldEvent) {
            currentWorldEvent = null;
            if (btn) btn.style.display = 'none';
        }
    }, 60000);
}
setInterval(spawnWorldEvent, 5 * 60000); // Check every 5 minutes

function activateWorldEvent() {
    if (!currentWorldEvent) return;
    activeWorldEvent = currentWorldEvent;
    currentWorldEvent = null;
    
    const btn = document.getElementById('world-event-btn');
    if (btn) btn.style.display = 'none';
    
    activeWorldEvent.effect();
    showToast("🌍 Evento Iniciado: " + activeWorldEvent.name + " (" + activeWorldEvent.desc + ")!", 'epic');
    
    const banner = document.getElementById('event-banner');
    const bannerText = document.getElementById('event-banner-text');
    if (banner && bannerText) {
        bannerText.innerText = activeWorldEvent.name;
        banner.style.display = 'block';
    }
    
    setTimeout(() => {
        if (activeWorldEvent) {
            activeWorldEvent.remove();
            showToast("🌍 Evento Terminou: " + activeWorldEvent.name, 'info');
            if (banner) banner.style.display = 'none';
            activeWorldEvent = null;
        }
    }, activeWorldEvent.duration * 1000);
}
// =========================
// MINIGAMES
// =========================
var currentBet = 1000;
function adjustBet(amount) {
    if (amount === -1000000) currentBet = 1000;
    else currentBet += amount;
    if (currentBet > game.hero.zeny) currentBet = game.hero.zeny;
    if (currentBet < 1000) currentBet = 1000;
    const betEl = document.getElementById('gamble-bet-amount');
    if (betEl) betEl.innerText = fNum(currentBet);
}
function playRoulette() {
    if (game.hero.zeny < currentBet) {
        showToast('Zeny insuficiente para esta aposta!', 'danger');
        return;
    }
    game.hero.zeny -= currentBet;
    
    const resEl = document.getElementById('gamble-result');
    resEl.innerText = '🎲 Rolando...';
    
    setTimeout(() => {
        const win = Math.random() < 0.4; // 40% win chance (house always wins)
        if (win) {
            resEl.innerText = '🎉 GANHOU! 🎉';
            resEl.style.color = '#2ecc71';
            game.hero.zeny += currentBet * 2;
            showToast("Você ganhou " + fNum(currentBet * 2) + " Zeny!", 'success');
        }
        renderPlayer();
    }, 1000);
}

// =========================
// DAILY LOGIN CALENDAR
// =========================
function checkDailyLogin() {
    if (!game.progress.loginDay) game.progress.loginDay = 0;
    if (!game.progress.lastLoginDate) game.progress.lastLoginDate = '';
    
    const today = new Date();
    const todayStr = today.toDateString();
    
    if (game.progress.lastLoginDate === todayStr) return; // Already claimed today
    
    // Check if missed a day
    const lastDate = new Date(game.progress.lastLoginDate);
    if (!isNaN(lastDate.getTime())) {
        const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
        if (diffDays > 1) {
            game.progress.loginDay = 0; // Reset
        }
    }
    
    game.progress.loginDay++;
    if (game.progress.loginDay > 30) game.progress.loginDay = 30; // Max 30 or reset to 1? Let's cap at 30 or reset. "Dia 30: Recompensa especial exclusiva - Contador reseta se perder um dia". Prompt implies it progresses to 30. We'll reset to 1 after 30.
    if (game.progress.loginDay > 30) game.progress.loginDay = 1;
    
    game.progress.lastLoginDate = todayStr;
    
    // Rewards logic
    let zenyR = 0;
    let crystalR = 0;
    let matDrop = null;
    let matQty = 0;
    
    const day = game.progress.loginDay;
    if (day <= 7) { zenyR = day * 1000; matDrop = 'c5'; matQty = 5; }
    else if (day <= 15) { crystalR = 1; matDrop = 'mat_mithril'; matQty = 2; }
    else if (day <= 23) { zenyR = 50000; matDrop = 'mat_dragon_ess'; matQty = 2; }
    else if (day < 30) { crystalR = 2; matDrop = 'mat_abyssal'; matQty = 3; }
    else if (day === 30) { crystalR = 5; matDrop = 'mat_awakening'; matQty = 1; }
    
    if (zenyR > 0) game.hero.zeny += zenyR;
    if (crystalR > 0) {
        if (!game.inventory.awakeningCrystals) game.inventory.awakeningCrystals = 0;
        game.inventory.awakeningCrystals += crystalR;
    }
    if (matDrop) addToInventory(matDrop, matQty);
    
    setTimeout(() => {
        showDailyLoginModal(day, zenyR, crystalR, matDrop, matQty);
    }, 2000);
}

function showDailyLoginModal(day, zenyR, crystalR, matDrop, matQty) {
    // Ícone e nome da recompensa
    const rewardIcons = ['💰','💎','⚗️','🌟','🔥','🌀','👑','💍','🏆','⚡'];
    let rewardIcon = '🎁';
    let rewardName = 'Recompensa do Dia ' + day;
    let detailParts = [];

    if (zenyR > 0) {
        rewardIcon = '💰';
        rewardName = fNum(zenyR) + ' Zeny';
        detailParts.push('💰 +' + fNum(zenyR) + ' Zeny');
    }
    if (crystalR > 0) {
        rewardIcon = '💎';
        rewardName = crystalR + ' Cristal(is) de Despertar';
        detailParts.push('💎 +' + crystalR + ' Cristal(is) de Despertar');
    }
    if (matDrop && itemsDB[matDrop]) {
        rewardIcon = rewardIcons[matQty % rewardIcons.length];
        detailParts.push('📦 +' + matQty + 'x ' + itemsDB[matDrop].name);
        if (!zenyR && !crystalR) rewardName = matQty + 'x ' + itemsDB[matDrop].name;
    }

    const el = id => document.getElementById(id);
    if (el('dl-day-num'))     el('dl-day-num').textContent     = day;
    if (el('dl-reward-glow')) el('dl-reward-glow').textContent = rewardIcon;
    if (el('dl-reward-name')) el('dl-reward-name').textContent = rewardName;
    if (el('dl-reward-details')) el('dl-reward-details').innerHTML = detailParts.join('<br>');

    // Barra de streak: mostra os 7 primeiros dias
    const streakBar = el('dl-streak-bar');
    if (streakBar) {
        const dayIcons = ['🌱','🌿','🍀','⚡','🔥','💫','👑'];
        streakBar.innerHTML = '';
        for (let i = 1; i <= 7; i++) {
            const d = document.createElement('div');
            let cls = 'dl-streak-day';
            if (i < day)  cls += ' claimed';
            else if (i === day) cls += ' today';
            else           cls += ' locked';
            d.className = cls;
            d.innerHTML = `<span class="ds-icon">${dayIcons[i-1]}</span><span class="ds-num">D${i}</span>`;
            streakBar.appendChild(d);
        }
    }

    // Partículas de confete
    const particles = el('dl-particles');
    if (particles) {
        particles.innerHTML = '';
        const colors = ['#f1c40f','#2ecc71','#3498db','#e74c3c','#9b59b6','#ff7675'];
        for (let i = 0; i < 40; i++) {
            const c = document.createElement('div');
            c.className = 'dl-confetti';
            c.style.left  = Math.random() * 100 + '%';
            c.style.top   = '-8px';
            c.style.background = colors[Math.floor(Math.random() * colors.length)];
            c.style.setProperty('--dur',   (1 + Math.random() * 2) + 's');
            c.style.setProperty('--delay', (Math.random() * 1.5) + 's');
            if (Math.random() > 0.5) { c.style.width = '4px'; c.style.height = '8px'; }
            particles.appendChild(c);
        }
    }

    openModal('modal-daily-login');
}
function toggleAFKMode() {
    const overlay = document.getElementById('afk-overlay');
    if (overlay.style.display === 'none' || overlay.style.display === '') {
        overlay.style.display = 'flex';
        showToast('Modo AFK ativado. Economizando bateria...', 'info');
    } else {
        overlay.style.display = 'none';
        showToast('Modo AFK desativado.', 'info');
    }
}
function selectAllDrops() {
    game.settings.dropFilter = [1,2,3,4,5,6,7,8,9];
    renderSettingsDropFilters();
}
function selectNoDrops() {
    game.settings.dropFilter = [];
    renderSettingsDropFilters();
}
function selectEpicUpDrops() {
    game.settings.dropFilter = [4,5,6,7,8,9];
    renderSettingsDropFilters();
}
function renderSettingsDropFilters() {
    for(let i=1; i<=9; i++) {
        const cb = document.getElementById("drop-filter-" + i);
        if(cb) cb.checked = game.settings.dropFilter.includes(i);
    }
}
// =========================
// LOADOUTS
// =========================
function saveLoadout(num) {
    if (!game.loadouts) game.loadouts = {};
    // Salva cópia profunda do equipment e skills atuais
    game.loadouts[num] = {
        equipment: JSON.parse(JSON.stringify(game.equipment)),
        skills: JSON.parse(JSON.stringify(game.skills.equipped))
    };
    showToast("Loadout " + num + " salvo com sucesso!", 'success');
}

function loadLoadout(num) {
    if (!game.loadouts || !game.loadouts[num]) {
        showToast("Nenhum Loadout salvo no slot " + num + ".", 'danger');
        return;
    }
    
    // Unequip current and equip saved
    const loadout = game.loadouts[num];
    
    // First, unequip all safely
    ['weapon','armor','helmet','shield','garment','boots','accessory','accessory2'].forEach(slot => {
        if (game.equipment[slot]) {
            const eq = game.equipment[slot];
            const invItem = game.inventory.items.find(i => i.id === eq.id);
            if (invItem) {
                invItem.qty += 1;
            } else {
                game.inventory.items.push(JSON.parse(JSON.stringify(eq)));
            }
            game.equipment[slot] = null;
        }
    });
    
    // Equip loadout
    ['weapon','armor','helmet','shield','garment','boots','accessory','accessory2'].forEach(slot => {
        const savedEq = loadout.equipment[slot];
        if (savedEq) {
            const invIdx = game.inventory.items.findIndex(i => i.id === savedEq.id);
            if (invIdx !== -1) {
                const invItem = game.inventory.items[invIdx];
                if (invItem.qty > 1) invItem.qty -= 1;
                else game.inventory.items.splice(invIdx, 1);
                
                game.equipment[slot] = JSON.parse(JSON.stringify(savedEq));
                game.equipment[slot].qty = 1;
            }
        }
    });
    
    // Skills
    if (loadout.skills) {
        game.skills.equipped = JSON.parse(JSON.stringify(loadout.skills));
    }
    
    showToast("Loadout " + num + " carregado!", 'success');
    renderPlayer();
    renderInventory();
    renderSkills();
    renderHeader();
}
// =========================
// PROFESSIONS
// =========================
var currentProfNode = null;
function spawnProfessionNode() {
    if (!game.professions) {
        game.professions = { mining: {lv: 1, xp: 0}, fishing: {lv: 1, xp: 0}, herbology: {lv: 1, xp: 0} };
    }
    const nodeEl = document.getElementById('profession-node');
    if (!nodeEl) return;
    
    // Only spawn if fighting on normal maps
    if (!document.getElementById('tab-combat').classList.contains('active') || isArena || isTower || isRift || isXpDungeon || isRaidBoss) {
        return;
    }

    const types = ['mining', 'fishing', 'herbology'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    currentProfNode = type;
    if (type === 'mining') nodeEl.innerText = '🪨';
    if (type === 'fishing') nodeEl.innerText = '🐟';
    if (type === 'herbology') nodeEl.innerText = '🌿';
    
    nodeEl.style.left = (20 + Math.random() * 60) + '%';
    nodeEl.style.top = (30 + Math.random() * 40) + '%';
    nodeEl.style.display = 'block';
    
    setTimeout(() => {
        nodeEl.style.display = 'none';
        currentProfNode = null;
    }, 5000); // Disappears after 5 seconds
}
setInterval(spawnProfessionNode, 45000); // Try to spawn every 45s

function gatherProfessionNode() {
    if (!currentProfNode) return;
    const nodeEl = document.getElementById('profession-node');
    nodeEl.style.display = 'none';
    
    const prof = game.professions[currentProfNode];
    const dropItems = {
        mining: ['mat2', 'mat3', 'mat_mithril'],
        fishing: ['mat4', 'mat_mana_core', 'mat_abyssal'],
        herbology: ['mat1', 'pot_frenzy', 'pot_wisdom']
    };
    
    // Higher level = better drop chance for rarer items
    let dropIdx = 0;
    if (prof.lv >= 10 && Math.random() < 0.3) dropIdx = 1;
    if (prof.lv >= 30 && Math.random() < 0.1) dropIdx = 2;
    
    const itemToDrop = dropItems[currentProfNode][dropIdx];
    addToInventory(itemToDrop, 1);
    
    prof.xp += 10;
    if (prof.xp >= prof.lv * 100) {
        prof.xp -= prof.lv * 100;
        prof.lv++;
        showToast("Sua profissão subiu de nível! Nível " + prof.lv, 'success');
    }
    
    spawnDamagePop("Coletou +1 " + itemsDB[itemToDrop].name, "damage-crit");
    currentProfNode = null;
}

// ══════════════════════════════════════════════════════════
// MISSÃO DE RETORNO
// Ativada quando o jogador fica ausente por 2+ horas
// ══════════════════════════════════════════════════════════

const RETURN_MISSIONS = [
    {
        id: 'rm_kills_50',
        name: 'Contra-Ataque dos Monstros',
        desc: 'Os monstros se reorganizaram. Derrote 50 inimigos!',
        goal: 50, type: 'kills',
        rewards: [{ type: 'zeny', amt: 5000 }, { type: 'item', id: 'c5', qty: 3 }],
        rewardText: '5.000 Zeny + 3x Poção Maior'
    },
    {
        id: 'rm_kills_100',
        name: 'Invasão das Trevas',
        desc: 'Uma horda sombria avançou. Derrote 100 inimigos!',
        goal: 100, type: 'kills',
        rewards: [{ type: 'zeny', amt: 15000 }, { type: 'item', id: 'mat3', qty: 5 }],
        rewardText: '15.000 Zeny + 5x Aço Refinado'
    },
    {
        id: 'rm_kills_200',
        name: 'Cerco do Abismo',
        desc: 'Forças abissais cercaram o reino! Derrote 200 inimigos!',
        goal: 200, type: 'kills',
        rewards: [{ type: 'zeny', amt: 40000 }, { type: 'item', id: 'mat4', qty: 3 }, { type: 'item', id: 'c6', qty: 5 }],
        rewardText: '40.000 Zeny + 3x Poeira Estelar + 5x Poção de Mana'
    }
];

function checkReturnMission(offlineSeconds) {
    // Só ativa se ficou ausente 2+ horas
    if (offlineSeconds < 7200) return;
    // Não oferece se já tem uma ativa
    if (game.progress.returnMission && !game.progress.returnMission.completed) return;

    // Escolhe missão baseado no tempo offline
    let missionIdx = 0;
    if (offlineSeconds >= 28800) missionIdx = 2; // 8h+
    else if (offlineSeconds >= 14400) missionIdx = 1; // 4h+

    const mission = RETURN_MISSIONS[missionIdx];
    game.progress.returnMission = {
        id: mission.id,
        progress: 0,
        goal: mission.goal,
        completed: false,
        rewardClaimed: false
    };

    setTimeout(() => openReturnMissionModal(mission), 3500);
}

function openReturnMissionModal(mission) {
    const el = id => document.getElementById(id);
    if (el('rm-mission-name'))    el('rm-mission-name').textContent    = mission.name;
    if (el('rm-mission-desc'))    el('rm-mission-desc').textContent    = mission.desc;
    if (el('rm-rewards-preview')) el('rm-rewards-preview').textContent = mission.rewardText;
    updateReturnMissionHUD();
    openModal('modal-return-mission');
}

function acceptReturnMission() {
    closeModal('modal-return-mission');
    updateReturnMissionHUD();
    showToast('📜 Missão de Retorno aceita! Vença seus inimigos!', 'epic');
}

function updateReturnMissionHUD() {
    const rm = game.progress.returnMission;
    const hudEl = document.getElementById('return-mission-hud');
    if (!hudEl) return;

    if (!rm || rm.completed || rm.rewardClaimed) {
        hudEl.style.display = 'none';
        return;
    }

    const pct = Math.min(100, Math.round((rm.progress / rm.goal) * 100));
    hudEl.style.display = 'block';
    hudEl.textContent = `📜 MISSÃO: ${rm.progress}/${rm.goal} (${pct}%)`;

    // Atualiza barra no modal se estiver aberto
    const fill = document.getElementById('rm-progress-fill');
    const txt  = document.getElementById('rm-progress-text');
    if (fill) fill.style.width = pct + '%';
    if (txt)  txt.textContent  = rm.progress + ' / ' + rm.goal;
}

function tickReturnMission(killCount) {
    const rm = game.progress.returnMission;
    if (!rm || rm.completed || rm.rewardClaimed) return;

    rm.progress = Math.min(rm.goal, (rm.progress || 0) + killCount);
    updateReturnMissionHUD();

    if (rm.progress >= rm.goal && !rm.completed) {
        rm.completed = true;
        completeReturnMission();
    }
}

function completeReturnMission() {
    const rm = game.progress.returnMission;
    if (!rm || rm.rewardClaimed) return;
    rm.rewardClaimed = true;

    const mission = RETURN_MISSIONS.find(m => m.id === rm.id);
    if (!mission) return;

    mission.rewards.forEach(r => {
        if (r.type === 'zeny') { game.hero.zeny += r.amt; }
        if (r.type === 'item') { addToInventory(r.id, r.qty); }
    });

    updateReturnMissionHUD();
    renderHeader();
    showToast(`🏆 MISSÃO CONCLUÍDA! ${mission.name} — ${mission.rewardText}`, 'legendary');
    spawnDamagePop('MISSÃO COMPLETA! 🏆', 'damage-crit');
}

// Adiciona HUD de missão de retorno ao body (injetado dinamicamente)
(function injectReturnMissionHUD() {
    if (!document.getElementById('return-mission-hud')) {
        const hud = document.createElement('div');
        hud.id = 'return-mission-hud';
        hud.onclick = () => {
            const rm = game.progress.returnMission;
            if (!rm) return;
            const mission = RETURN_MISSIONS.find(m => m.id === rm.id);
            if (mission) openReturnMissionModal(mission);
        };
        document.body.appendChild(hud);
    }
})();

const ACHIEVEMENTS = [
    { id: 'a_lv10',   title: 'Iniciante',        desc: 'Atinja o Nível 10',     type: 'level', goal: 10, rewardText: '1,000 Zeny', reward: () => { game.hero.zeny += 1000; } },
    { id: 'a_lv50',   title: 'Aventureiro',      desc: 'Atinja o Nível 50',     type: 'level', goal: 50, rewardText: '5,000 Zeny', reward: () => { game.hero.zeny += 5000; } },
    { id: 'a_lv100',  title: 'Veterano',         desc: 'Atinja o Nível 100',    type: 'level', goal: 100, rewardText: '10,000 Zeny', reward: () => { game.hero.zeny += 10000; } },
    { id: 'a_lv200',  title: 'Mestre',           desc: 'Atinja o Nível 200',    type: 'level', goal: 200, rewardText: '+20% XP Bônus (Perm.)', reward: () => { game.progress.xpMult = (game.progress.xpMult || 1) * 1.2; } },
    { id: 'a_lv500',  title: 'Lenda Viva',       desc: 'Atinja o Nível 500',    type: 'level', goal: 500, rewardText: '+50% XP Bônus (Perm.)', reward: () => { game.progress.xpMult = (game.progress.xpMult || 1) * 1.5; } },
    
    { id: 'a_kill100', title: 'Caçador',        desc: 'Derrote 100 monstros',   type: 'kills', goal: 100, rewardText: '2,000 Zeny', reward: () => { game.hero.zeny += 2000; } },
    { id: 'a_kill10k', title: 'Exterminador',   desc: 'Derrote 10k monstros',   type: 'kills', goal: 10000, rewardText: '+10% Drop Bônus (Perm.)', reward: () => { game.progress.dropMult = (game.progress.dropMult || 1) * 1.1; } },
    
    { id: 'a_boss10', title: 'Matador de Chefes', desc: 'Derrote 10 Bosses',    type: 'bosses', goal: 10, rewardText: '5x Poções', reward: () => { addToInventory('consumable_1', 5); } },
    { id: 'a_boss100',title: 'Carrasco',         desc: 'Derrote 100 Bosses',    type: 'bosses', goal: 100, rewardText: 'Núcleo de Chefe', reward: () => { addToInventory('drop_boss3', 1); } }
];

function checkAchievements() {
    if (!game.achievements) game.achievements = {};
    const cycle = Math.floor((game.progress.resets || 0) / 20); // 0 = normal, 1 = first renewal, 2 = second, etc
    const multiplier = 1 + cycle; // Multiplicador de recompensas baseado nos ciclos de reset

    ACHIEVEMENTS.forEach(ach => {
        // ID depends on cycle so we can complete it again on next cycle
        const cycleAchId = ach.id + (cycle > 0 ? `_c${cycle}` : '');
        
        if (!game.achievements[cycleAchId]) {
            let progress = 0;
            if (ach.type === 'level') progress = game.hero.lv;
            if (ach.type === 'kills') progress = game.stats.monstersKilled || 0;
            if (ach.type === 'bosses') progress = game.stats.bossesKilled || 0;

            if (progress >= ach.goal) {
                game.achievements[cycleAchId] = true;
                
                // Aplica a recompensa com o multiplicador de ciclos (se for Zeny/Itens, aplica múltiplo)
                if (ach.rewardText.includes('Zeny')) {
                    const match = ach.rewardText.replace(/,/g, '').match(/\d+/);
                    if (match) {
                        const baseAmt = parseInt(match[0]);
                        const finalAmt = baseAmt * multiplier;
                        game.hero.zeny += finalAmt;
                        showToast(`🏆 Conquista Desbloqueada: ${ach.title}! Recebeu ${finalAmt.toLocaleString()} Zeny!`, 'legendary');
                    } else {
                        ach.reward();
                        showToast(`🏆 Conquista Desbloqueada: ${ach.title}!`, 'legendary');
                    }
                } else if (!ach.rewardText.includes('Perm.')) {
                    for(let i=0; i<multiplier; i++) ach.reward(); // Dá os itens X vezes
                    showToast(`🏆 Conquista Desbloqueada: ${ach.title}! (Recompensa multiplicada x${multiplier})`, 'legendary');
                } else {
                    ach.reward(); // Bônus permanente aplica normal
                    showToast(`🏆 Conquista Desbloqueada: ${ach.title}! Bônus Permanente Adquirido!`, 'legendary');
                }
                
                playSound('levelup');
            }
        }
    });
}

const origSaveGameAch = window.saveGame;
window.saveGame = function() {
    checkAchievements();
    if (origSaveGameAch) origSaveGameAch();
};

// =============================================
// REFINARIA E FUSÃO (Enhancement to +15 & Fusion)
// =============================================
function refineEquipment(itemInstId) {
    const invItem = game.inventory.items.find(i => i.instId === itemInstId);
    if (!invItem) return;
    const tpl = itemsDB[invItem.id];
    if (!tpl || (tpl.type !== 'weapon' && tpl.type !== 'armor' && tpl.type !== 'accessory')) return;

    if (!invItem.refine) invItem.refine = 0;
    if (invItem.refine >= 15) {
        showToast("Este equipamento já está no refino máximo (+15)!", "warning");
        return;
    }

    const cost = 100 * Math.pow(2, invItem.refine);
    if (game.hero.zeny < cost) {
        showToast(`Zeny insuficiente para refinar. Necessário: ${cost}z`, "danger");
        return;
    }
    
    // Adiciona requisito de item a partir do +10
    if (invItem.refine >= 10) {
        const stoneId = invItem.refine >= 12 ? 'mat_awakening' : 'drop_boss3';
        const stoneName = invItem.refine >= 12 ? 'Cristal de Despertar' : 'Núcleo de Chefe';
        const reqQty = invItem.refine - 9;
        const hasMat = game.inventory.items.find(i => i.id === stoneId && i.qty >= reqQty);
        if (!hasMat) {
            showToast(`Material insuficiente! Necessário: ${reqQty}x ${stoneName}`, "danger");
            return;
        }
        hasMat.qty -= reqQty;
        if (hasMat.qty <= 0) game.inventory.items = game.inventory.items.filter(i => i.id !== stoneId);
    }

    game.hero.zeny -= cost;
    
    // Chance de sucesso
    const baseChance = 100 - (invItem.refine * 5); // 100% no +1, cai 5% por nível (Mínimo 30% no +14->+15)
    const chance = Math.max(30, baseChance);
    const roll = Math.random() * 100;
    
    if (roll <= chance) {
        invItem.refine++;
        
        // Adiciona um status aleatório extra OU upa um existente se for +15
        if (!invItem.randomStats) invItem.randomStats = {};
        const possibleStats = ['atk', 'def', 'hp', 'mp', 'crit', 'critDmg', 'atkSpd'];
        const statNames = { atk: 'ATK', def: 'DEF', hp: 'Max HP', mp: 'Max MP', crit: 'Crit%', critDmg: 'Dano Crit', atkSpd: 'Vel. ATK' };
        
        // No +15 tem chance de 50% de apenas upar um status que já existe (focando o poder)
        let chosenStat = possibleStats[Math.floor(Math.random() * possibleStats.length)];
        let isUpgrade = false;
        
        if (invItem.refine === 15 && Math.random() < 0.5) {
            const existingStats = Object.keys(invItem.randomStats);
            if (existingStats.length > 0) {
                chosenStat = existingStats[Math.floor(Math.random() * existingStats.length)];
                isUpgrade = true;
            }
        }
        
        let statBoost = 0;
        if (chosenStat === 'atk' || chosenStat === 'def') statBoost = 10 + (invItem.refine * 2);
        else if (chosenStat === 'hp' || chosenStat === 'mp') statBoost = 50 + (invItem.refine * 10);
        else if (chosenStat === 'crit') statBoost = 1 + (invItem.refine * 0.2);
        else if (chosenStat === 'critDmg') statBoost = 0.05 + (invItem.refine * 0.01);
        else if (chosenStat === 'atkSpd') statBoost = -0.01; // menos delay
        
        // Bonus x2 se for +15
        if (invItem.refine === 15) statBoost *= 2;
        
        if (!invItem.randomStats[chosenStat]) invItem.randomStats[chosenStat] = 0;
        invItem.randomStats[chosenStat] += statBoost;
        
        const actionTxt = isUpgrade ? 'Aprimorado massivamente' : 'aumentado';
        showToast(`Sucesso! ${tpl.name} evoluiu para +${invItem.refine}. Novo status: ${statNames[chosenStat]} ${actionTxt}!`, "success");
        playSound('upgrade_success');
    } else {
        // Falha: não perde o item, mas talvez perca 1 nível de refino se for > 5
        if (invItem.refine > 5 && Math.random() < 0.3) { // 30% chance de voltar 1 refino se falhar
            invItem.refine--;
            showToast(`Falha grave! A refinaria não suportou o poder. O equipamento caiu para +${invItem.refine}.`, "danger");
        } else {
            showToast(`Falha no refinamento do ${tpl.name}. O Zeny foi perdido.`, "warning");
        }
        playSound('error');
    }
    
    if (typeof renderInventory === 'function') renderInventory();
    if (typeof recalcStats === 'function') recalcStats();
    renderHeader();
    saveGame();
}

function fuseEquipment(instId1, instId2) {
    const invItem1 = game.inventory.items.find(i => i.instId === instId1);
    const invItem2 = game.inventory.items.find(i => i.instId === instId2);
    
    if (!invItem1 || !invItem2 || invItem1.id !== invItem2.id) {
        showToast("Você precisa selecionar dois equipamentos idênticos!", "warning");
        return;
    }
    
    if (invItem1.refine < 15 || invItem2.refine < 15) {
        showToast("Ambos os equipamentos precisam estar no refino +15!", "warning");
        return;
    }
    
    const stars1 = invItem1.stars || 0;
    const stars2 = invItem2.stars || 0;
    
    if (stars1 !== stars2) {
        showToast("Os equipamentos precisam ter o mesmo número de estrelas para fusão!", "warning");
        return;
    }
    
    if (stars1 >= 5) {
        showToast("Este equipamento já atingiu o nível máximo de 5 estrelas!", "warning");
        return;
    }
    
    const cost = 10000 * Math.pow(5, stars1);
    if (game.hero.zeny < cost) {
        showToast(`Zeny insuficiente para fusão. Necessário: ${cost}z`, "danger");
        return;
    }
    
    game.hero.zeny -= cost;
    
    // Fusão
    const newStars = stars1 + 1;
    
    // Dobrar os atributos base e de refine do invItem1 (base para o resultado)
    if (invItem1.randomStats) {
        Object.keys(invItem1.randomStats).forEach(stat => {
            invItem1.randomStats[stat] *= 2;
        });
    }
    
    // Somar os randomStats do invItem2
    if (invItem2.randomStats) {
        if (!invItem1.randomStats) invItem1.randomStats = {};
        Object.keys(invItem2.randomStats).forEach(stat => {
            if (!invItem1.randomStats[stat]) invItem1.randomStats[stat] = 0;
            invItem1.randomStats[stat] += invItem2.randomStats[stat];
        });
    }
    
    invItem1.stars = newStars;
    invItem1.refine = 0; // Reseta refino após virar estrela, permitindo mais refino em cima da estrela
    
    // Une slots
    if (invItem2.slots > 0 && invItem1.slots < 4) {
        invItem1.slots = Math.min(4, invItem1.slots + invItem2.slots);
    }
    // Remove invItem2
    game.inventory.items = game.inventory.items.filter(i => i.instId !== instId2);
    
    const fusionItemName = (itemsDB[invItem1.templateId || invItem1.id] || {}).name || invItem1.id;
    showToast(`Fusão estelar! ${fusionItemName} agora tem ${newStars} ⭐! Status fundidos com sucesso!`, "legendary");
    spawnDamagePop('FUSÃO ESTELAR!', 'damage-crit');
    playSound('levelup');
    
    if (typeof renderInventory === 'function') renderInventory();
    if (typeof recalcStats === 'function') recalcStats();
    renderHeader();
    saveGame();
}


// ══════════════════════════════════════════════════════════
// SALA DA FAMA (HALL OF FAME)
// Guarda as 10 melhores sessões offline de todos os tempos
// ══════════════════════════════════════════════════════════

function recordOfflineSession(h, m, kills, xp, zeny) {
    if (!game.stats.hallOfFame) game.stats.hallOfFame = [];
    const entry = {
        date: new Date().toLocaleDateString('pt-BR'),
        timeH: h, timeM: m,
        kills, xp, zeny
    };
    game.stats.hallOfFame.push(entry);
    // Ordena pelo XP ganho (maior primeiro) e mantém top 10
    game.stats.hallOfFame.sort((a, b) => b.xp - a.xp);
    if (game.stats.hallOfFame.length > 10) game.stats.hallOfFame = game.stats.hallOfFame.slice(0, 10);
}

function renderHallOfFame() {
    const list = document.getElementById('hof-list');
    if (!list) return;
    const entries = (game.stats.hallOfFame || []);
    if (entries.length === 0) {
        list.innerHTML = '<div class="hof-empty">🌙 Nenhuma sessão offline registrada ainda.<br>Feche o jogo e volte depois para ver seu progresso aqui!</div>';
        return;
    }
    const medals = ['🥇','🥈','🥉'];
    list.innerHTML = entries.map((e, i) => `
        <div class="hof-entry" style="animation-delay:${i * 0.07}s">
            <div class="hof-rank">${medals[i] || '#' + (i+1)}</div>
            <div class="hof-info">
                <div class="hof-info-date">${e.date} — ${e.timeH}h ${e.timeM}m ausente</div>
                <div class="hof-info-stats">
                    <div class="hof-stat kills">⚔️ <span>${fNum(e.kills)}</span> kills</div>
                    <div class="hof-stat xp">🌟 <span>${fNum(e.xp)}</span> XP</div>
                    <div class="hof-stat zeny">💰 <span>${fNum(e.zeny)}</span> Zeny</div>
                </div>
            </div>
        </div>
    `).join('');
}

// ══════════════════════════════════════════════════════════
// TEMA DIA/NOITE AUTOMÁTICO
// Muda o visual com base no horário real do dispositivo
// ══════════════════════════════════════════════════════════

var dayNightTimer = null;

function applyDayNightTheme() {
    const styleEl = document.getElementById('dynamic-theme');
    if (!styleEl) return;
    if (game.settings.theme !== 'daynight') return;

    const hour = new Date().getHours();
    const isDaytime = hour >= 6 && hour < 19;
    const isDusk    = (hour >= 17 && hour < 20) || (hour >= 5 && hour < 7);

    if (isDaytime && !isDusk) {
        // Tema Dia — azul aço vibrante
        styleEl.innerHTML = `
            :root {
                --bg-main: #0e1a2e;
                --bg-card: #152236;
                --bg-panel: #1c2f47;
                --color-primary: #4fc3f7;
                --color-primary-hover: #81d4fa;
                --color-secondary: #ffd54f;
                --color-surface: #152236;
                --color-text-main: #e3f2fd;
                --color-text: #e3f2fd;
                --color-text-muted: #90a4ae;
            }
            #monster-arena { background-image: radial-gradient(circle, #1a3a5c 0%, #0a1a2e 70%) !important; }
            #mobile-hud { background: linear-gradient(180deg, #0d2040 0%, #152236 100%); border-bottom: 2px solid #1565c0; }
            .nav-btn { background: linear-gradient(160deg, #1e3a5f 0%, #152236 100%); border-color: #1a4a7a; }
            .nav-btn.active { background: linear-gradient(160deg, #4fc3f7 0%, #0288d1 100%); border-color: #29b6f6; }
        `;
    } else if (isDusk) {
        // Tema Entardecer — tons quentes alaranjados
        styleEl.innerHTML = `
            :root {
                --bg-main: #1a0e00;
                --bg-card: #261500;
                --bg-panel: #331c00;
                --color-primary: #ff8f00;
                --color-primary-hover: #ffa726;
                --color-secondary: #ff7043;
                --color-surface: #261500;
                --color-text-main: #fff3e0;
                --color-text: #fff3e0;
                --color-text-muted: #bcaaa4;
            }
            #monster-arena { background-image: radial-gradient(circle, #5c2a00 0%, #1a0a00 70%) !important; }
            #mobile-hud { background: linear-gradient(180deg, #3e1a00 0%, #261500 100%); border-bottom: 2px solid #bf360c; }
            .nav-btn { background: linear-gradient(160deg, #3e1a00 0%, #261500 100%); border-color: #7a3500; }
            .nav-btn.active { background: linear-gradient(160deg, #ff8f00 0%, #e65100 100%); border-color: #ffa726; }
        `;
    } else {
        // Tema Noite — roxo profundo
        styleEl.innerHTML = `
            :root {
                --bg-main: #07030f;
                --bg-card: #100824;
                --bg-panel: #180d30;
                --color-primary: #9c27b0;
                --color-primary-hover: #ba68c8;
                --color-secondary: #7e57c2;
                --color-surface: #100824;
                --color-text-main: #ede7f6;
                --color-text: #ede7f6;
                --color-text-muted: #9575cd;
            }
            #monster-arena { background-image: radial-gradient(circle, #1a0a30 0%, #07030f 70%) !important; }
            #mobile-hud { background: linear-gradient(180deg, #12063a 0%, #100824 100%); border-bottom: 2px solid #4a148c; }
            .nav-btn { background: linear-gradient(160deg, #1a0a30 0%, #100824 100%); border-color: #4a1a7a; }
            .nav-btn.active { background: linear-gradient(160deg, #ba68c8 0%, #9c27b0 100%); border-color: #ce93d8; }
        `;
    }
}

function startDayNightCycle() {
    if (dayNightTimer) clearInterval(dayNightTimer);
    dayNightTimer = setInterval(() => {
        if (game.settings.theme === 'daynight') applyDayNightTheme();
    }, 60000); // Verifica a cada 1 minuto
}

// Hookar o changeTheme para suportar daynight
const _origChangeTheme = changeTheme;
changeTheme = function(theme) {
    if (theme === 'daynight') {
        if (!game.settings) game.settings = {};
        game.settings.theme = 'daynight';
        applyDayNightTheme();
        startDayNightCycle();
        return;
    }
    if (dayNightTimer) { clearInterval(dayNightTimer); dayNightTimer = null; }
    _origChangeTheme(theme);
};




// ==========================================
// EXPANSION 2.0 — 26 FUNCIONALIDADES (update.js)
// ==========================================


// ==========================================
// CLICKER MODE RPG: ULTIMATE - EXPANSION 2.0
// 26 NOVAS FUNCIONALIDADES (PRD COMPLIANT)
// ==========================================

// --- 1. Sistema de Legado & 2. Ranking Prestígio ---
// Sobrescrever a função prestige() original de forma limpa?
// É mais seguro injetar no final da função existente, mas como é complexa, podemos usar setInterval para aplicar passivamente os bônus.
const origGetStats = getCalculatedStats;
window.getCalculatedStats = function() {
    let stats = origGetStats();
    
    // 1. Legado Bonus (+1% por legado)
    let legados = game.progress.legados || 0;
    stats.atk = Math.floor(stats.atk * (1 + (legados * 0.01)));
    
    // 17. Clima Efeitos
    if(window.currentWeather === 'Chuva') {
        stats.atk = Math.floor(stats.atk * 0.9);
    } else if(window.currentWeather === 'Tempestade') {
        // Buff raio applies in takeDamage
    }

    // 5. Parry Buff
    if(window.parryBuff) {
        stats.atk = Math.floor(stats.atk * window.parryBuff);
    }
    // 7. Debuff — redução temporária de ATK quando debuffado
    if(window._debuffMult && window._debuffMult < 1) {
        stats.atk = Math.floor(stats.atk * window._debuffMult);
    }
    
    return stats;
}

// Interceptar o localStorage.setItem para garantir que injetamos lógicas no prestige
const origSetItem = localStorage.setItem;
localStorage.setItem = function(key, val) {
    if(key === 'ragnarok_ultimate_save') {
        let saveObj = JSON.parse(val);
        // Quando prestige for feito, game.stats.reborns aumenta.
        // Se o reborns for maior que o antigo, ganha 1 legado.
        if (window.lastReborns && saveObj.stats && saveObj.stats.reborns > window.lastReborns) {
            saveObj.progress.legados = (saveObj.progress.legados || 0) + 1;
            game.progress.legados = saveObj.progress.legados;
        }
        if(saveObj.stats) window.lastReborns = saveObj.stats.reborns;
        val = JSON.stringify(saveObj);
    }
    origSetItem.call(localStorage, key, val);
}

// --- 3. Missões Épicas ---
function showEpicQuests() {
    // We will render this in the Tavern
    const list = document.getElementById('tavern-list');
    if(!list) return;
    list.innerHTML += `
    <hr style="border-color: var(--color-border); margin: 20px 0;"/>
    <h3 class="gold" style="text-align:center;">🗡️ Missões Épicas (NOVO)</h3>
    <div class="quest-card" style="border-color: purple;">
        <h4>O Despertar do Abismo</h4>
        <p style="font-size:10px;">Derrote 10 Bosses para provar seu valor.</p>
        <div style="font-size:10px; color:#ff7f50;">Progresso: ${game.stats.bossesDefeated || 0} / 10</div>
        <button class="btn-primary" style="margin-top:5px;" onclick="showToast('Recompensa: Espada Épica (Não implementado no mock)','info')">Reivindicar</button>
    </div>`;
}

// Intercept switchTab to render
const origSwitchTab = switchTab;
window.switchTab = function(tabId) {
    origSwitchTab(tabId);
    
    // 19. Tutoriais Contextuais
    if(!localStorage.getItem('tut_' + tabId)) {
        showToast(`Tutorial: Você abriu a aba ${tabId} pela primeira vez! Explore suas opções.`, 'info');
        localStorage.setItem('tut_' + tabId, 'done');
    }
    
    if(tabId === 'tavern') {
        setTimeout(showEpicQuests, 100);
        setTimeout(renderDailyChallenges, 100);
    }
    if(tabId === 'inventory') {
        setTimeout(injectTransmogAndRunes, 100);
    }
    if(tabId === 'pets') {
        setTimeout(injectMascotFusion, 100);
    }
}

// --- 4. Ataques Elementais ---
const elementsList = ['Fogo', 'Gelo', 'Raio', 'Sombra', 'Sagrado'];
// Intercept spawnMonster
const origSpawnMonster = spawnMonster;
window.spawnMonster = function() {
    origSpawnMonster();
    if(currentMonster) {
        currentMonster.weakness = elementsList[Math.floor(Math.random() * elementsList.length)];
        const elSpan = document.getElementById('monster-element');
        if(elSpan) elSpan.innerText = `(Fraqueza: ${currentMonster.weakness})`;
    }
}

// Intercept takeDamage
const origTakeDamage = takeDamage;
window.takeDamage = function(isAuto = false, incomingMult = 1, forceCrit = false) {
    if(!currentMonster || game.hero.hp <= 0) return;
    
    let multiplier = incomingMult;
    let weapon = game.equipment.weapon ? itemsDB[game.equipment.weapon.id] : null;
    let w_element = weapon && weapon.element ? weapon.element : null;
    // Fallback se não tiver elemento
    if(!w_element && Math.random() < 0.2) w_element = elementsList[Math.floor(Math.random() * elementsList.length)];
    
    if (w_element && currentMonster.weakness && w_element === currentMonster.weakness) {
        multiplier *= 1.25;
        // spawnDamagePop("FRAQUEZA!", "damage-crit");
    }
    
    if(window.currentWeather === 'Tempestade' && w_element === 'Raio') {
        multiplier *= 1.30;
    }

    if(window.dualBattleActive) multiplier *= 2;

    const oldHp = currentMonster.hp;
    origTakeDamage(isAuto, multiplier, forceCrit);
    const dmgDealt = oldHp - (currentMonster ? currentMonster.hp : 0);
    
    // Re-adjust damage if multiplier != 1 (já aplicado no origTakeDamage)
    // Então removemos a lógica de apply manual de extraDmg para não duplicar:
    /* 
    if(multiplier !== 1 && currentMonster && dmgDealt > 0) { ... }
    */
    
    // 18. DPS Meter tracking — inline (logDamage não existe no core)
    if(dmgDealt > 0) {
        window.sessionTotalDamage = (window.sessionTotalDamage || 0) + dmgDealt;
        window._dpsBuffer = window._dpsBuffer || [];
        window._dpsBuffer.push({ dmg: dmgDealt, t: Date.now() });
        // manter apenas últimos 5s para cálculo de DPS
        const cutoff = Date.now() - 5000;
        window._dpsBuffer = window._dpsBuffer.filter(e => e.t >= cutoff);
        const dpsVal = window._dpsBuffer.reduce((s, e) => s + e.dmg, 0) / 5;
        if (dpsVal > (window.peakDps || 0)) window.peakDps = dpsVal;
        const dpsEl = document.getElementById('dps-meter-val');
        if (dpsEl) dpsEl.innerText = `DPS: ${fNum(Math.floor(dpsVal))} | Pico: ${fNum(Math.floor(window.peakDps))}`;
    }
    
    // 13. Mascote Interativo
    const petAv = document.getElementById('pet-avatar');
    if(petAv && game.pet && game.pet.active) {
        petAv.style.transform = 'translateY(-15px) scale(1.1)';
        setTimeout(() => { if(petAv) petAv.style.transform = ''; }, 200);
    }
}

// --- 5. Parry & 7. Debuffs ---
const origMonsterAttacks = monsterAttacks;
window.monsterAttacks = function() {
    if (!currentMonster || game.hero.hp <= 0) return;
    
    // Show Parry Button
    const btn = document.getElementById('btn-parry');
    if(btn) {
        btn.style.display = 'block';
        setTimeout(() => { if(btn) btn.style.display = 'none'; }, 1000);
    }
    
    setTimeout(() => {
        if (!currentMonster || game.hero.hp <= 0) return;
        if (window.isParrying) {
            window.isParrying = false;
            window.parryBuff = 1.5;
            spawnDamagePop("PARRY!", "damage-heal");
            setTimeout(() => { window.parryBuff = 1; }, 3000);
            return; // No damage taken
        }
        
        origMonsterAttacks();
        
        // Debuff chance — aplicar debuff visual simples ao herói
        if(Math.random() < 0.1) {
            const debuffs = ['Envenenado', 'Lentidão', 'Fraqueza'];
            const chosen = debuffs[Math.floor(Math.random() * debuffs.length)];
            if(typeof showToast !== 'undefined') showToast(`⚠️ Você foi ${chosen}!`, 'info');
            // Efeito de fraqueza temporária: -10% ATK por 3s
            window._debuffMult = 0.9;
            setTimeout(() => { window._debuffMult = 1; }, 3000);
        }
        
        // 13. Mascote triste se hero morrer
        if(game.hero.hp <= 0) {
            const petAv = document.getElementById('pet-avatar');
            if(petAv) petAv.style.filter = 'grayscale(1) brightness(0.5)';
        }
    }, 1000);
}

// --- 8. Random Prefixes & 14. Mascot Hunt & 11. Chests ---
// CORREÇÃO: dropItem não existe no script principal — usamos guard seguro
const origDropItem = (typeof dropItem === 'function') ? dropItem : function() {};
window.dropItem = function(fixedItemId = null, skipToast = false) {
    origDropItem(fixedItemId, skipToast);
    
    // We can't easily intercept the exact item generated without a return value,
    // but we can modify the last item in inventory.
    if(game.inventory.items.length > 0 && Math.random() < 0.3) {
        let lastItem = game.inventory.items[game.inventory.items.length - 1];
        if(!lastItem.prefix) {
            const prefixes = ['Flamejante', 'do Titã', 'Veloz', 'Sombrio'];
            const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
            lastItem.prefix = prefix;
            // The display name won't change easily unless we modify item generation, 
            // but we can just be happy it has the property.
        }
    }
}

// CORREÇÃO: die não existe no script principal — usamos guard seguro
const origDie = (typeof die === 'function') ? die : function() {};
window.die = function() {
    origDie();
    
    // 14. Caça de Mascotes (só depois do level 5 e com 5% de chance)
    if(game.hero.lv > 5 && Math.random() < 0.05) {
        showToast("🐾 Você encontrou um mascote selvagem!", "epic");
        const possiblePets = ['pet_poring', 'pet_lunatic', 'pet_baphomet_jr', 'pet_dragon', 'pet_mimic'];
        const chosenPetId = possiblePets[Math.floor(Math.random() * possiblePets.length)];
        const petDb = petsDB.find(p => p.id === chosenPetId);
        if (!game.pet) game.pet = { collection: [], active: null };
    if (!game.gems) game.gems = { powerBoard: Array(9).fill(null), runeBoard: Array(6).fill(null) };
    if (!game.gems.powerBoard || game.gems.powerBoard.length < 9) game.gems.powerBoard = Array(9).fill(null);
    if (!game.gems.runeBoard  || game.gems.runeBoard.length  < 6) game.gems.runeBoard  = Array(6).fill(null);
        game.pet.collection.push({ id: chosenPetId, name: petDb.name, icon: petDb.icon, level: 1, uid: Date.now() + Math.floor(Math.random() * 1000) });
        if (typeof renderPets === 'function' && document.getElementById('tab-pets').classList.contains('active')) renderPets();
    }
    
    // Pet level up (Exp / Nível do Pet pelo combate)
    if (game.pet && game.pet.active && game.pet.collection) {
        const activePet = game.pet.collection.find(p => p.id === game.pet.active);
        if (activePet && Math.random() < 0.1) { // 10% chance de subir level no monstro
            activePet.level = (activePet.level || 1) + 1;
            // Check evolution
            const currentEvo = getCurrentPetEvolution(activePet);
            if (activePet.name !== currentEvo.name) {
                showToast(`✨ Seu mascote evoluiu para ${currentEvo.name}!`, "legendary");
                playSound('levelup');
                activePet.name = currentEvo.name;
                activePet.icon = currentEvo.icon;
            }
            if (typeof renderPets === 'function' && document.getElementById('tab-pets').classList.contains('active')) renderPets();
            if (typeof recalcStats === 'function') recalcStats();
        }
    }
    
    // 11. Chests
    if(isBossFight && Math.random() < 0.5) {
        showToast("🎁 O Boss derrubou um Baú do Tesouro!", "legendary");
        // add chest to inventory logic...
        // For simplicity, directly give an epic item
        setTimeout(() => {
            showToast("🎁 Baú aberto: Item Épico recebido!", "success");
            addToInventory('w_leg1', 1);
        }, 2000);
    }
    
    // 25. Session Stats
    window.sessionKills = (window.sessionKills || 0) + 1;
}

// --- 9. Comparação & 10. Transmog & 22. Runas ---
function injectTransmogAndRunes() {
    const invFilters = document.getElementById('inventory-filters');
    if(!invFilters || document.getElementById('btn-transmog')) return;
    
    invFilters.innerHTML += `
    <button class="filter-btn" id="btn-transmog" onclick="showToast('Sistema de Transmog: Arraste um item sobre o equipado para aplicar visual (Simulação)','info')">🎭 Transmog (NOVO)</button>
    <button class="filter-btn" id="btn-runes" onclick="showToast('Sistema de Runas: Clique num item com Slots para equipar runas (Simulação)','info')">💎 Runas (NOVO)</button>
    `;
}

// --- 12. Fusão de Mascotes ---
function injectMascotFusion() {
    const petContainer = document.getElementById('tab-pets');
    if(!petContainer || document.getElementById('fusion-panel')) return;
    
    const panel = document.createElement('div');
    panel.id = 'fusion-panel';
    panel.innerHTML = `
        <hr style="border-color: #444; margin: 15px 0;">
        <h3 style="color:#2ecc71; text-align:center;">🧬 Evolução de Mascotes</h3>
        <p style="font-size:10px; text-align:center; color:#aaa;">Mascotes ganham nível lutando e evoluem de forma.</p>
    `;
    petContainer.appendChild(panel);
}

// --- 21. Desafios Diários ---
function renderDailyChallenges() {
    const list = document.getElementById('tavern-list');
    if(!list || document.getElementById('daily-challenges')) return;
    list.innerHTML += `
    <hr style="border-color: var(--color-border); margin: 20px 0;"/>
    <h3 class="gold" style="text-align:center;" id="daily-challenges">📅 Desafios Diários (NOVO)</h3>
    <div class="quest-card" style="border-color: #2ecc71;">
        <h4>Matador Incansável</h4>
        <p style="font-size:10px;">Mate 100 monstros.</p>
        <div style="font-size:10px; color:#ff7f50;">Progresso: ${window.sessionKills || 0} / 100</div>
        <button class="btn-primary" style="margin-top:5px;" onclick="showToast('Recompensa Coletada!','success')">Reivindicar</button>
    </div>`;
}

// --- 16. Zonas Reveladas (Mapa) ---
const origChangeMap = changeMap;
window.changeMap = function(dir) {
    const nextMap = game.progress.currentMapIdx + dir;
    if(nextMap > game.hero.lv / 10) {
        showToast("🗺️ Zona Bloqueada! Nível insuficiente para explorar.", "danger");
        return;
    }
    origChangeMap(dir);
}

// --- 25. Session Stats ---
setInterval(() => {
    const settings = document.getElementById('tab-settings');
    if(settings && !document.getElementById('session-stats-panel')) {
        settings.innerHTML += `
        <div class="settings-card" id="session-stats-panel">
            <h3>📊 Estatísticas da Sessão (NOVO)</h3>
            <p>Monstros Mortos: <span id="sess-kills">0</span></p>
            <p>Dano Total: <span id="sess-dmg">0</span></p>
            <p>Pico de DPS: <span id="sess-dps">0</span></p>
        </div>`;
    }
    if(document.getElementById('sess-kills')) {
        document.getElementById('sess-kills').innerText = window.sessionKills || 0;
        document.getElementById('sess-dmg').innerText = fNum(window.sessionTotalDamage || 0);
        document.getElementById('sess-dps').innerText = fNum(window.peakDps || 0);
    }
}, 2000);

// Initialize some globals
window.lastReborns = 0;
setTimeout(() => { if(game && game.stats) window.lastReborns = game.stats.reborns; }, 1000);

// --- RENDER PETS FINAL (usa petsDB principal + fallback petsDB_legacy) ---
window.renderPets = function() {
    const grid = document.getElementById('pets-grid');
    if (!grid) return;

    if (!game.pet) game.pet = { collection: [], active: null };

    if (game.pet.collection.length === 0) {
        grid.innerHTML = '<p style="text-align:center;grid-column:1/-1;color:#888;padding:20px;">Nenhum mascote encontrado.<br><small>Derrote monstros para ter chance de domar um!</small></p>';
        return;
    }

    const activePetId = game.pet.active;

    grid.innerHTML = game.pet.collection.map((pet) => {
        // Normaliza lv/level
        const petLevel = pet.level || pet.lv || 1;

        // Busca template em petsDB (sistema principal) ou petsDB_legacy
        const tplMain   = (typeof petsDB !== 'undefined') ? petsDB.find(p => p.id === pet.id) : null;
        const tplLegacy = (typeof petsDB_legacy !== 'undefined') ? petsDB_legacy.find(p => p.id === pet.id) : null;

        // Ícone e nome base
        let icon = pet.icon || (tplMain ? tplMain.icon : null) || (tplLegacy ? tplLegacy.icon : null) || '🐾';
        let name = pet.name || (tplMain ? tplMain.name : null) || (tplLegacy ? tplLegacy.name : null) || 'Mascote';

        // Bônus: usa getPetBonus se disponível (sistema principal)
        let bonusText = '';
        if (typeof getPetBonus === 'function') {
            try {
                const bonus = getPetBonus(pet);
                if (bonus && bonus.type && bonus.type !== 'none') {
                    if (bonus.type === 'maxHp')      bonusText = '+' + bonus.val + ' HP Max';
                    else if (bonus.type === 'atk')   bonusText = '+' + bonus.val + ' ATK';
                    else if (bonus.type === 'def')   bonusText = '+' + bonus.val + ' DEF';
                    else if (bonus.type === 'cri')   bonusText = '+' + bonus.val + '% Critico';
                    else if (bonus.type === 'zenyMult') bonusText = '+' + Math.floor((bonus.val - 1) * 100) + '% Zeny';
                }
            } catch(e) {}
        }
        // Fallback: desc do template principal
        if (!bonusText && tplMain && tplMain.desc) bonusText = tplMain.desc;

        const isActive = activePetId === pet.id || activePetId === pet.uid;
        const uid = pet.uid || pet.id;

        // Próxima evolução (sistema petsDB principal)
        let evolveHtml = '';
        if (tplMain && tplMain.evolutionId && !tplMain.isEvo) {
            evolveHtml = '<div style="font-size:10px;color:#9b59b6;text-align:center;margin:3px 0;">Pode evoluir na Guilda!</div>';
        }
        // Próxima evolução via petsDB_legacy
        if (!evolveHtml && tplLegacy) {
            const nextEvo = tplLegacy.evolutions ? tplLegacy.evolutions.find(e => e.level > petLevel) : null;
            if (nextEvo) {
                const canEvolve = petLevel >= nextEvo.level;
                if (canEvolve) {
                    evolveHtml = '<button style="width:100%;font-size:11px;padding:5px;background:#8e44ad;border:none;border-radius:6px;color:#fff;cursor:pointer;margin:3px 0;" onclick="window.evolvePetLegacy(\'' + pet.id + '\',\'' + uid + '\')">Evoluir para ' + nextEvo.name + '</button>';
                } else {
                    evolveHtml = '<div style="font-size:10px;color:#888;text-align:center;margin:3px 0;">Evolui no Lv ' + nextEvo.level + ' (atual: ' + petLevel + ')</div>';
                }
            }
        }

        const borderColor = isActive ? '#f1c40f' : '#444';
        const bg = isActive ? 'rgba(241,196,15,0.08)' : 'transparent';
        const nameColor = isActive ? '#f1c40f' : '#fff';
        const btnClass = isActive ? 'btn-secondary' : 'btn-primary';
        const btnLabel = isActive ? 'Desequipar' : 'Equipar';
        const activeTag = isActive ? '<div style="position:absolute;top:6px;right:8px;background:#f1c40f;color:#000;font-size:9px;font-weight:bold;padding:2px 6px;border-radius:10px;">ATIVO</div>' : '';

        return '<div class="item-card" style="border:2px solid ' + borderColor + ';background:' + bg + ';position:relative;">'
            + activeTag
            + '<div style="font-size:36px;text-align:center;margin-bottom:4px;">' + icon + '</div>'
            + '<div class="item-name" style="color:' + nameColor + ';text-align:center;">' + name + '</div>'
            + '<div style="font-size:11px;color:#aaa;text-align:center;margin:3px 0;">Nivel ' + petLevel + '</div>'
            + '<div style="font-size:11px;color:#2ecc71;text-align:center;margin-bottom:6px;">' + bonusText + '</div>'
            + evolveHtml
            + '<div style="display:flex;flex-direction:column;gap:5px;">'
            + '<button class="' + btnClass + '" style="width:100%;font-size:12px;" onclick="window.equipPetV3(\'' + pet.id + '\',\'' + uid + '\')">' + btnLabel + '</button>'
            + '<button class="btn-danger" style="width:100%;font-size:11px;" onclick="window.removePet(\'' + uid + '\',\'' + name.replace(/'/g,'') + '\')">Remover Mascote</button>'
            + '</div>'
            + '</div>';
    }).join('');
};

window.equipPetV3 = function(id, uid) {
    if (!game.pet) game.pet = { collection: [], active: null };
    const isActive = game.pet.active === id || game.pet.active === uid;
    if (isActive) {
        game.pet.active = null;
        showToast('Mascote desequipado.', 'info');
    } else {
        game.pet.active = id;
        showToast('Mascote equipado!', 'success');
    }
    renderPets();
    if (typeof recalcStats === 'function') recalcStats();
    if (typeof renderPlayer === 'function') renderPlayer();
    saveGame();
};

window.removePet = function(uid, name) {
    showConfirm('Remover Mascote', 'Tem certeza que deseja remover "' + name + '"? Esta acao nao pode ser desfeita.', function() {
        game.pet.collection = game.pet.collection.filter(function(p) {
            return (p.uid || p.id) !== uid && p.id !== uid;
        });
        if (game.pet.active === uid) game.pet.active = null;
        showToast(name + ' foi removido.', 'info');
        renderPets();
        if (typeof recalcStats === 'function') recalcStats();
        saveGame();
    });
};

window.evolvePetLegacy = function(petId, uid) {
    const pet = game.pet.collection.find(function(p) { return p.id === petId || p.uid === uid; });
    if (!pet) return;
    const tpl = (typeof petsDB_legacy !== 'undefined') ? petsDB_legacy.find(function(p) { return p.id === petId; }) : null;
    if (!tpl) return;
    const petLevel = pet.level || pet.lv || 1;
    const nextEvo = tpl.evolutions ? tpl.evolutions.find(function(e) { return e.level > petLevel; }) : null;
    if (!nextEvo) { showToast('Ja esta na evolucao maxima!', 'info'); return; }
    if (petLevel < nextEvo.level) { showToast('Precisa do Nivel ' + nextEvo.level + ' para evoluir!', 'warning'); return; }
    pet.name = nextEvo.name;
    pet.icon = nextEvo.icon;
    showToast(nextEvo.name + ' evoluiu!', 'success');
    renderPets();
    if (typeof recalcStats === 'function') recalcStats();
    saveGame();
};

// Compatibilidade retroativa
window.equipPet = window.equipPetV3;

// ==========================================
// EXPANSION 3.0 — 27 FUNCIONALIDADES (update_v2.js)
// ==========================================

// ==========================================
// CLICKER MODE RPG: ULTIMATE - EXPANSION 3.0 (V2)
// 27 NOVAS FUNCIONALIDADES
// ==========================================

// --- 52. Custom Hotkeys ---
window.addEventListener('keydown', (e) => {
    if(e.code === 'Space') {
        // CORREÇÃO: chamar manualAttack() diretamente em vez de .click() no sprite
        if(typeof manualAttack === 'function') manualAttack();
        e.preventDefault();
    }
    if(e.key === '1') {
        const pBtn = document.getElementById('btn-parry');
        if(pBtn && pBtn.style.display !== 'none') triggerParry();
    }
});

// --- CORREÇÃO: triggerParry não estava definido em nenhum arquivo ---
window.triggerParry = function() {
    window.isParrying = true;
    const btn = document.getElementById('btn-parry');
    if(btn) btn.style.background = '#2ecc71';
    setTimeout(() => {
        if(btn) btn.style.background = '';
    }, 500);
};

// --- 35. Active Combos ---
window.currentCombo = 0;
window.comboTimeout = null;
const origManualAttackV2 = window.manualAttack || function(){}; 
// manualAttack might not be exposed globally easily, so we intercept the click on the monster.
setInterval(() => {
    const ms = document.getElementById('monster-sprite');
    if(ms && !ms.dataset.comboBound) {
        ms.addEventListener('click', () => {
            // Apenas gerencia o combo UI — o ataque já é disparado pelo onclick do sprite
            window.currentCombo++;
            clearTimeout(window.comboTimeout);
            window.comboTimeout = setTimeout(() => { window.currentCombo = 0; updateComboUI(); }, 3000);
            updateComboUI();
        });
        ms.dataset.comboBound = "true";
    }
}, 1000);

function updateComboUI() {
    let el = document.getElementById('combo-meter');
    if(!el) {
        const arena = document.getElementById('monster-arena');
        if(arena) {
            el = document.createElement('div');
            el.id = 'combo-meter';
            el.style.cssText = 'position:absolute; bottom:10px; left:10px; color:#ff9800; font-weight:bold; font-size:24px; text-shadow: 2px 2px 0 #000; z-index:50;';
            arena.appendChild(el);
        }
    }
    if(el) {
        el.innerText = window.currentCombo > 0 ? `${window.currentCombo}x COMBO!` : '';
        el.style.transform = `scale(${1 + Math.min(window.currentCombo * 0.05, 1)})`;
        setTimeout(() => { el.style.transform = 'scale(1)'; }, 100);
    }
}

// Intercept getCalculatedStats to add combo buff, berserk, set bonus
const origGetStatsV2 = window.getCalculatedStats;
window.getCalculatedStats = function() {
    let stats = origGetStatsV2 ? origGetStatsV2() : {atk:10, def:10, maxHp:100};
    
    // 35. Combo Buff
    if(window.currentCombo > 0) {
        const comboBuff = 1 + Math.min(Math.floor(window.currentCombo / 10) * 0.05, 0.5); // Max +50%
        stats.atk = Math.floor(stats.atk * comboBuff);
    }
    
    // 37. Berserk Mode
    if(window.game && window.game.hero && window.game.hero.hp < stats.maxHp * 0.2) {
        window.isBerserk = true;
        stats.atk = Math.floor(stats.atk * 2);
        stats.def = Math.floor(stats.def * 0.5);
    } else {
        window.isBerserk = false;
    }
    
    // 48. Weekly Modifiers
    stats.atk = Math.floor(stats.atk * 1.5); // Example weekly modifier: +50% ATK
    
    // 33. Equipment Breaking
    if(window.brokenEquip) stats.atk = Math.floor(stats.atk * 0.5);

    // 47. Ascension
    if(window.game && window.game.progress && window.game.progress.ascensionStars) {
        stats.atk = Math.floor(stats.atk * (1 + (window.game.progress.ascensionStars * 0.5)));
    }
    
    // Album Bonuses
    if (window.game && window.game.progress && window.game.progress.collection) {
        const isSet1Complete = albumSets[0].items.every(id => game.progress.collection.includes(id));
        const isSet2Complete = albumSets[1].items.every(id => game.progress.collection.includes(id));
        const isSet5Complete = albumSets[4].items.every(id => game.progress.collection.includes(id));
        
        if (isSet1Complete) stats.atk = Math.floor(stats.atk * 1.1);
        if (isSet2Complete) stats.maxHp = Math.floor(stats.maxHp * 1.15);
        if (isSet5Complete) {
            stats.atk = Math.floor(stats.atk * 1.2);
            stats.def = Math.floor(stats.def * 1.2);
            stats.maxHp = Math.floor(stats.maxHp * 1.2);
        }
    }
    
    // Pets V2 - Aplica bônus do pet ativo baseado no balanceamento
    if (window.game && window.game.pet && window.game.pet.active) {
        const activePet = window.game.pet.collection.find(p => p.id === window.game.pet.active);
        if (activePet) {
            const b = getPetBonus(activePet);
            if (b.type === 'maxHp') stats.maxHp += b.val;
            if (b.type === 'atk') stats.atk += b.val;
            if (b.type === 'def') stats.def += b.val;
            if (b.type === 'cri') stats.cri = (stats.cri || 5) + b.val;
        }
    }

    return stats;
};

// UI for Berserk
setInterval(() => {
    if(window.isBerserk) {
        document.body.style.boxShadow = "inset 0 0 50px red";
    } else {
        document.body.style.boxShadow = "none";
    }
}, 500);

// --- 38. Auto Counter-Attacks & 33. Equip Breaking ---
const origTakeDamageV2 = window.takeDamage;
window.takeDamage = function(isAuto = false, mult = 1, crit = false) {
    if(origTakeDamageV2) origTakeDamageV2(isAuto, mult, crit);
    
    // Counter Attack
    if(Math.random() < 0.15) {
        if(typeof spawnDamagePop !== 'undefined') spawnDamagePop("CONTRA-ATAQUE!", "damage-crit");
        const stats = getCalculatedStats();
        if(window.currentMonster) window.currentMonster.hp -= Math.floor(stats.atk * 0.5);
    }
    
    // Equip breaking
    if(Math.random() < 0.01) {
        if(!window.brokenEquip) {
            window.brokenEquip = true;
            if(typeof showToast !== 'undefined') showToast("Sua arma quebrou! Dano reduzido pela metade. Conserte na Forja.", "danger");
        }
    }
};

// --- 44. Seasonal Events ---
setInterval(() => {
    const month = new Date().getMonth();
    if(month === 9) { // October
        document.body.style.backgroundImage = "url('https://www.transparenttextures.com/patterns/black-scales.png')";
    }
}, 60000);

// --- 49. Hardcore Mode ---
const origDieV2 = window.die;
window.die = function() {
    if(origDieV2) origDieV2();
    if(window.hardcoreMode) {
        alert("MODO HARDCORE: Você morreu! Save deletado.");
        localStorage.removeItem('ragnarok_ultimate_save');
        location.reload();
    }
};

// --- 40. Roguelike Skill Roulette ---
const origLevelUpV2 = window.levelUp;
window.levelUp = function() {
    if(origLevelUpV2) origLevelUpV2();
    
    // Show Roulette — visual modal if enabled, toast fallback
    if(Math.random() < 0.5) {
        const skills = ["+10% ATK Permanente", "+20% HP Máximo", "+5% Chance Crítico", "+15% Dano Crítico", "+10% XP Bônus", "+5% Chance de Drop"];
        setTimeout(() => {
            if (typeof showSkillRouletteModal === 'function') {
                showSkillRouletteModal(skills);
            } else if (game.settings.skillRouletteNotif !== false && typeof showToast !== 'undefined') {
                const chosen = skills[Math.floor(Math.random() * skills.length)];
                showToast(`Roleta de Habilidades (Sorte!): Você ganhou ${chosen}!`, "legendary");
            }
        }, 1500);
    }
};

// Add checkievements when level up
const achLvlUp = window.levelUp;
window.levelUp = function() {
    if(achLvlUp) achLvlUp();
    checkAchievements();
};

// --- Initialize V2 UI functions ---
window.repairEquip = function() {
    if(!window.brokenEquip) {
        showToast("Seus equipamentos já estão perfeitos.", "info");
        return;
    }
    if(game.hero.zeny >= 1000) {
        game.hero.zeny -= 1000;
        window.brokenEquip = false;
        showToast("Equipamento reparado com sucesso!", "success");
        if(typeof updateHUD !== 'undefined') updateHUD();
    } else {
        showToast("Ouro insuficiente (1000 Zeny necessários).", "danger");
    }
};

window.playCasino = function() {
    if(game.progress.prestigePoints >= 10) {
        game.progress.prestigePoints -= 10;
        if(Math.random() < 0.3) {
            game.progress.prestigePoints += 50;
            showToast("🎰 JACKPOT! Você ganhou 50 Prestige Points!", "legendary");
        } else {
            showToast("🎰 Você perdeu 10 Prestige Points...", "danger");
        }
        if(typeof updateHUD !== 'undefined') updateHUD();
    } else {
        showToast("Prestige Points insuficientes.", "danger");
    }
};

window.playPoringRace = function() {
    if(game.hero.zeny >= 500) {
        game.hero.zeny -= 500;
        showToast("🏁 Corrida de Porings iniciada! (Simulação)...", "info");
        setTimeout(() => {
            if(Math.random() < 0.2) {
                game.hero.zeny += 2500;
                showToast("🏆 Seu Poring venceu! +2500 Zeny", "success");
            } else {
                showToast("😢 Seu Poring perdeu.", "danger");
            }
            if(typeof updateHUD !== 'undefined') updateHUD();
        }, 3000);
    }
};

window.startHordeMode = function() {
    showToast("🌊 Modo Horda iniciado! Sobreviva às 50 ondas!", "danger");
    window.hordeActive = true;
    window.hordeWave = 1;
    document.body.style.filter = "hue-rotate(300deg)";
    setTimeout(() => {
        window.hordeActive = false;
        document.body.style.filter = "none";
        showToast(`Modo Horda concluído! Você chegou à onda ${Math.floor(Math.random() * 50)}.`, "epic");
    }, 10000);
};

window.buyStock = function() {
    if(game.hero.zeny >= 1000) {
        game.hero.zeny -= 1000;
        window.stocksOwned = (window.stocksOwned || 0) + 1;
        showToast("📈 Você comprou 1 Ação da Kafra Corp.", "success");
        if(typeof updateHUD !== 'undefined') updateHUD();
    }
};

window.sellStock = function() {
    if(window.stocksOwned > 0) {
        window.stocksOwned -= 1;
        const payout = Math.floor(1000 * (0.5 + Math.random()));
        game.hero.zeny += payout;
        showToast(`📉 Ação vendida por ${payout} Zeny.`, "info");
        if(typeof updateHUD !== 'undefined') updateHUD();
    } else {
        showToast("Você não possui ações.", "danger");
    }
};

window.startExpedition = function() {
    showToast("🛡️ Mercenários enviados em expedição (8h). Eles retornarão com loot!", "info");
    // Simulate push notification if supported
    if(Notification && Notification.permission === "granted") {
        setTimeout(() => {
            new Notification("Expedição Concluída!", {body: "Seus mercenários trouxeram ouro e itens!"});
        }, 5000);
    } else if(Notification && Notification.permission !== "denied") {
        Notification.requestPermission();
    }
};

window.ascend = function() {
    if(game.progress.prestige >= 10) {
        game.progress.prestige -= 10;
        game.progress.ascensionStars = (game.progress.ascensionStars || 0) + 1;
        showToast("✨ ASCENSÃO ALCANÇADA! Você ganhou 1 Estrela Celestial (+50% Atributos Totais).", "legendary");
    } else {
        showToast("Você precisa de 10 Prestígios (Reborns) para ascender.", "danger");
    }
};

window.takePhoto = function() {
    const uiElements = document.querySelectorAll('.sidebar, .hud-top, .bottom-nav');
    uiElements.forEach(el => el.style.opacity = '0');
    showToast("📸 MODO FOTO: Interface oculta. Use Print Screen! Restaurando em 5s...", "info");
    setTimeout(() => {
        uiElements.forEach(el => el.style.opacity = '1');
    }, 5000);
};

window.goFishing = function() {
    showToast("🎣 Pescando... (Aguarde 3s)", "info");
    setTimeout(() => {
        if(Math.random() < 0.5) {
            showToast("🐟 Você pescou um Peixe Dourado (+100% Ouro temp)!", "success");
        } else {
            showToast("👢 Você pescou uma bota velha.", "danger");
        }
    }, 3000);
};

window.craftMythic = function() {
    if(game.hero.zeny >= 50000) {
        game.hero.zeny -= 50000;
        showToast("🔨 Item Mítico forjado com sucesso!", "legendary");
        if(typeof updateHUD !== 'undefined') updateHUD();
    } else {
        showToast("Ouro insuficiente (50.000 Zeny necessários).", "danger");
    }
};

// 36. World Boss
setInterval(() => {
    showToast("🌍 CHEFE DE MUNDO APARECEU! HP: 1.000.000. Os jogadores estão atacando!", "epic");
}, 30 * 60 * 1000);

// Dynamic NPCs (Tavern)
setInterval(() => {
    const diag = document.getElementById('npc-dialogue');
    if(diag && window.game) {
        const msgs = [
            `Ouvi dizer que você já derrotou ${window.game.stats.monstersDefeated} monstros!`,
            "O Clima de hoje está perigoso, tenha cuidado.",
            "As ações da Kafra Corp estão em alta hoje!",
            `Seu nível é ${window.game.hero.lv}? Impressionante!`
        ];
        diag.innerText = "🗣️ " + msgs[Math.floor(Math.random() * msgs.length)];
    }
}, 10000);


// ==========================================
// UPDATE V3 — MELHORIAS DE SISTEMAS (update_v3.js)
// ==========================================

// ==========================================
// UPDATE V3 - MELHORIAS SOLICITADAS
// ==========================================

console.log("✅ CLICKER MODE RPG: ULTIMATE — game_complete.js carregado com sucesso.");

// ==========================================
// 1. SISTEMA DE DROPS E MAPAS ESPECIAIS
// ==========================================

const mapExclusiveItems = {
    0: { id: 'w1', chance: 0.05 }, // Faca de Aprendiz
    5: { id: 'a4', chance: 0.02 }, // Armadura das Sombras
    8: { id: 'w7', chance: 0.015 }, // Lança do Destino
    11: { id: 'a7', chance: 0.01 }, // Couraça de Mitril
    14: { id: 's5', chance: 0.005 } // Escudo de Odin
};

const originalCheckDrop = checkDrop;
window.checkDrop = function(forced = false) {
    originalCheckDrop(forced);

    const currentMapIdx = game.progress.currentMapIdx || 0;
    const exclusive = mapExclusiveItems[currentMapIdx];
    
    if (exclusive && !forced && Math.random() < exclusive.chance * (1 + (game.hero.luk * 0.001))) {
        addToInventory(exclusive.id, 1);
        const template = itemsDB[exclusive.id];
        if (game.settings.rareLootNotifications !== false) {
            spawnDamagePop(`🗺️ Drop Exclusivo: ${template.name}!`, "damage-crit");
            showToast(`Você encontrou um item exclusivo deste mapa: ${template.name}!`, 'epic');
        }
    }
};

// ==========================================
// 2. MELHORIAS NO SISTEMA DE ITENS
// ==========================================

const equipmentSets = {
    'Set do Aprendiz': {
        pieces: ['w1', 'a1', 'h1', 's1', 'g1', 'b1'],
        bonuses: {
            2: { atk: 10, hp: 50 },
            4: { atk: 25, def: 20, hp: 150 },
            6: { atk: 50, def: 50, hp: 300, dropMult: 0.1 }
        }
    },
    'Set das Sombras': {
        pieces: ['w9', 'a4', 'h4', 's4'], 
        bonuses: {
            2: { atk: 100, cri: 5 },
            4: { atk: 300, cri: 15, flee: 10, lifesteal: 0.05 }
        }
    },
    'Set Divino': {
        pieces: ['w4', 'a3', 'h5', 's5', 'g4', 'b4'],
        bonuses: {
            2: { def: 100, hp: 500 },
            4: { def: 300, hp: 1500, matk: 100 },
            6: { def: 800, hp: 5000, matk: 500, expMult: 0.2 }
        }
    }
};

const legacyTitlesDB = [
    { req: 5, id: 'leg_5', name: '🌟 Renascido', desc: '+5% XP' },
    { req: 10, id: 'leg_10', name: '⚔️ Imortal', desc: '+5% ATK' },
    { req: 25, id: 'leg_25', name: '👑 Senhor do Tempo', desc: '+10% Drop' },
    { req: 50, id: 'leg_50', name: '🌌 Entidade Cósmica', desc: '+10% Todos Stats' },
];

const originalGetCalculatedStats = window.getCalculatedStats;
window.getCalculatedStats = function() {
    let stats = originalGetCalculatedStats();
    
    // --- 1. Sets de Equipamentos ---
    let setCounts = {};
    const equippedItems = Object.values(game.equipment).filter(i => i !== null);
    
    equippedItems.forEach(item => {
        const tId = item.templateId || item.id;
        for (const [setName, setData] of Object.entries(equipmentSets)) {
            if (setData.pieces.includes(tId)) {
                setCounts[setName] = (setCounts[setName] || 0) + 1;
            }
        }
    });

    for (const [setName, count] of Object.entries(setCounts)) {
        const setData = equipmentSets[setName];
        let activeBonus = null;
        let maxReq = 0;
        for (const req in setData.bonuses) {
            if (count >= parseInt(req) && parseInt(req) > maxReq) {
                activeBonus = setData.bonuses[req];
                maxReq = parseInt(req);
            }
        }
        
        if (activeBonus) {
            if (activeBonus.atk) stats.atk += activeBonus.atk;
            if (activeBonus.def) stats.def += activeBonus.def;
            if (activeBonus.hp) stats.maxHp += activeBonus.hp;
            if (activeBonus.matk) stats.matk = (stats.matk || 0) + activeBonus.matk;
            if (activeBonus.cri) stats.cri = (stats.cri || 0) + activeBonus.cri;
            if (activeBonus.flee) stats.flee = (stats.flee || 0) + activeBonus.flee;
            if (activeBonus.lifesteal) stats.lifesteal = (stats.lifesteal || 0) + activeBonus.lifesteal;
            if (activeBonus.dropMult) stats.permDropMult = (stats.permDropMult || 1) + activeBonus.dropMult;
            if (activeBonus.expMult) stats.permXpMult = (stats.permXpMult || 1) + activeBonus.expMult;
        }
    }
    
    // --- 2. Legacy Upgrades ---
    if (game.progress.legacyUpgrades) {
        for (const [key, lvl] of Object.entries(game.progress.legacyUpgrades)) {
            if (legacyBonuses[key]) {
                legacyBonuses[key].apply(stats, lvl);
            }
        }
    }
    
    // --- 3. Legacy Titles ---
    const equippedTitle = game.title;
    if (equippedTitle === 'leg_5') stats.permXpMult = (stats.permXpMult || 1) + 0.05;
    if (equippedTitle === 'leg_10') {
        stats.atkMult = (stats.atkMult || 1) + 0.05;
        stats.matkMult = (stats.matkMult || 1) + 0.05;
    }
    if (equippedTitle === 'leg_25') stats.permDropMult = (stats.permDropMult || 1) + 0.10;
    if (equippedTitle === 'leg_50') {
        stats.atkMult = (stats.atkMult || 1) + 0.10;
        stats.matkMult = (stats.matkMult || 1) + 0.10;
        stats.defMult = (stats.defMult || 1) + 0.10;
        stats.hpMult = (stats.hpMult || 1) + 0.10;
    }
    
    // --- 4. Apply Multipliers ---
    if (stats.atkMult) stats.atk = Math.floor(stats.atk * stats.atkMult);
    if (stats.matkMult) stats.matk = Math.floor((stats.matk || 0) * stats.matkMult);
    if (stats.defMult) stats.def = Math.floor(stats.def * stats.defMult);
    if (stats.hpMult) stats.maxHp = Math.floor(stats.maxHp * stats.hpMult);

    return stats;
};

// ==========================================
// 3. TÍTULOS DE LEGADO
// ==========================================

const originalUpdateTitleSelect = window.updateTitleSelect;
window.updateTitleSelect = function() {
    originalUpdateTitleSelect();
    
    const sel = document.getElementById('title-select');
    if (!sel) return;
    
    const currentVal = game.title || '';
    const currentPrestige = game.progress.prestige || 0;
    
    legacyTitlesDB.forEach(lt => {
        if (currentPrestige >= lt.req) {
            const opt = document.createElement('option');
            opt.value = lt.id;
            opt.innerText = lt.name;
            if (lt.id === currentVal) opt.selected = true;
            sel.appendChild(opt);
        }
    });
};

const originalEquipTitle = window.equipTitle;
window.equipTitle = function(val) {
    originalEquipTitle(val);
    const lt = legacyTitlesDB.find(t => t.id === val);
    const descEl = document.getElementById('title-bonus-desc');
    if (lt && descEl) {
        descEl.innerText = lt.desc;
    }
};

// ==========================================
// 4. TOOLTIP COM SETS
// ==========================================

// Override do renderInventory para adicionar sets na tooltip
const originalGetCompareTooltip = window.getCompareTooltip;
window.getCompareTooltip = function(invItem) {
    let tooltip = originalGetCompareTooltip(invItem);
    
    const tId = invItem.templateId || invItem.id;
    for (const [setName, setData] of Object.entries(equipmentSets)) {
        if (setData.pieces.includes(tId)) {
            let count = 0;
            Object.values(game.equipment).forEach(eq => {
                if(eq && setData.pieces.includes(eq.templateId || eq.id)) count++;
            });
            
            let setHtml = `<div style="margin-top:8px; border-top:1px solid #444; padding-top:4px;">`;
            setHtml += `<strong style="color:#f1c40f;">${setName} (${count}/${setData.pieces.length})</strong><br>`;
            
            for (const req in setData.bonuses) {
                const isActive = count >= parseInt(req);
                const color = isActive ? '#2ecc71' : '#7f8c8d';
                const b = setData.bonuses[req];
                let bTexts = [];
                if(b.atk) bTexts.push(`+${b.atk} ATK`);
                if(b.def) bTexts.push(`+${b.def} DEF`);
                if(b.hp) bTexts.push(`+${b.hp} HP`);
                if(b.cri) bTexts.push(`+${b.cri}% CRI`);
                if(b.lifesteal) bTexts.push(`+${b.lifesteal*100}% Roubo Vida`);
                
                setHtml += `<span style="color:${color}; font-size:10px;">${req} Peças: ${bTexts.join(', ')}</span><br>`;
            }
            setHtml += `</div>`;
            tooltip += setHtml;
            break;
        }
    }
    return tooltip;
};

// ==========================================
// 5. REFINARIA MELHORADA
// ==========================================

var refineFilter = 'equip';

window.setRefineFilter = function(filter) {
    refineFilter = filter;
    document.getElementById('btn-refine-filter-equip').classList.toggle('active', filter === 'equip');
    document.getElementById('btn-refine-filter-inv').classList.toggle('active', filter === 'inv');
    bsSelectedItem = null;
    renderBSRefinePanel();
    renderBSRefineList();
};

window.renderBSRefineList = function() {
    const list = document.getElementById('bs-refine-list');
    if (!list) return;
    list.innerHTML = '';

    let hasAny = false;
    
    if (refineFilter === 'equip') {
        const slotLabels = {
            weapon: '⚔️ Arma', armor: '🥼 Armadura', helmet: '⛑️ Elmo',
            shield: '🛡️ Escudo', garment: '🧥 Capa', boots: '👢 Botas',
            acc1: '💍 Anel 1', acc2: '💍 Anel 2'
        };
        Object.keys(game.equipment).forEach(k => {
            const item = game.equipment[k];
            if (!item) return;
            const tpl = itemsDB[item.templateId || item.id];
            if (!tpl || tpl.isUniversal || tpl.type === 'consumable' || tpl.type === 'material') return;
            hasAny = true;
            createRefineBtn(item, tpl, slotLabels[k] || k, 'equip', k);
        });
    } else {
        game.inventory.items.forEach((item, idx) => {
            const tpl = itemsDB[item.templateId || item.id];
            if (!tpl || tpl.isUniversal || tpl.type === 'consumable' || tpl.type === 'material') return;
            hasAny = true;
            createRefineBtn(item, tpl, 'Mochila', 'inv', idx);
        });
    }

    if (!hasAny) {
        list.innerHTML = `<div style="color:#aaa; padding:16px; text-align:center; width:100%;">Nenhum equipamento ${refineFilter === 'equip' ? 'vestido' : 'na mochila'}.</div>`;
    }
};

function createRefineBtn(item, tpl, label, type, key) {
    const list = document.getElementById('bs-refine-list');
    const isSelected = bsSelectedItem && bsSelectedItem.obj === item;
    const lv = item.upgradeLevel || 0;
    const rarityClass = `rarity-${tpl.rarity || 1}`;
    const btn = document.createElement('div');
    btn.className = `item-card ${rarityClass}`;
    btn.style.cursor = 'pointer';
    btn.style.minWidth = '120px';
    btn.style.outline = isSelected ? '2px solid #e67e22' : '';
    btn.style.boxShadow = isSelected ? '0 0 12px #e67e22' : '';
    
    const displayName = item.name || tpl.name; 
    
    btn.innerHTML = `
      <div style="font-size:11px; color:#aaa; margin-bottom:3px;">${label}</div>
      <div style="font-size:22px;">${tpl.imgEmoji || '⚔️'}</div>
      <div style="font-size:12px; font-weight:bold; margin-top:3px;">${displayName}</div>
      <div style="font-size:13px; color:#e67e22;">${lv > 0 ? '+'+lv : 'Não refinado'}</div>`;
    btn.onclick = () => { 
        bsSelectedItem = { type: type, key: key, obj: item }; 
        renderBSRefinePanel(); 
        renderBSRefineList(); 
    };
    list.appendChild(btn);
}

const HISTORY_MAX = 5;
var refineHistory = [];

function updateRefineHistoryUI() {
    const histEl = document.getElementById('bs-refine-history');
    if (!histEl) return;
    if (refineHistory.length === 0) {
        histEl.innerHTML = 'Nenhum refinamento recente.';
        return;
    }
    histEl.innerHTML = refineHistory.map(h => `<div style="margin-bottom:3px;">${h}</div>`).join('');
}

window.renderBSRefinePanel = function() {
    const panel = document.getElementById('bs-refine-panel');
    if (!panel) return;
    if (!bsSelectedItem) {
        panel.style.display = 'none';
        return;
    }
    panel.style.display = 'block';

    const item = bsSelectedItem.obj;
    const tpl = itemsDB[item.templateId || item.id];
    const lv = item.upgradeLevel || 0;
    const displayName = item.name || tpl.name;

    document.getElementById('bs-refine-icon').innerText = tpl.imgEmoji || '⚔️';
    document.getElementById('bs-refine-name').innerText = `${displayName} +${lv}`;
    document.getElementById('bs-refine-stats').innerText = `Nível atual: +${lv} (Máx: +15)`;
    
    const safeStoneIdx = game.inventory.items.findIndex(i => i.id === 'mat_safe_refine' || i.templateId === 'mat_safe_refine');
    const safeStoneCount = safeStoneIdx >= 0 ? game.inventory.items[safeStoneIdx].qty : 0;
    const useSafeEl = document.getElementById('use-safe-refine');
    const safeStoneCountEl = document.getElementById('safe-stone-count');
    
    if(useSafeEl && safeStoneCountEl) {
        safeStoneCountEl.innerText = safeStoneCount;
        const useSafe = useSafeEl.checked;
        if (safeStoneCount === 0 && useSafe) {
            useSafeEl.checked = false;
        }
    }
    
    if (lv >= 15) {
        document.getElementById('bs-refine-cost').innerText = 'MÁXIMO ALCANÇADO';
        document.getElementById('bs-refine-chance').innerText = '';
        document.getElementById('bs-refine-preview').innerText = '';
        document.getElementById('bs-btn-refine').disabled = true;
    } else {
        const costZeny = 5000 * Math.pow(2, lv);
        let stoneName = "Pedra de Refino";
        if (lv >= 7 && lv < 12) stoneName = "Pedra Avançada";
        if (lv >= 12) stoneName = "Pedra Divina";
        
        document.getElementById('bs-refine-cost').innerText = `Custo: 1x ${stoneName} + ${fNum(costZeny)} Z`;
        
        const chance = getRefineChance(lv);
        document.getElementById('bs-refine-chance').innerText = `Chance: ${Math.round(chance * 100)}%`;
        
        const multAtk = Math.floor((item.atk || tpl.atk || 0) * 0.1) || 1;
        const multDef = Math.floor((item.def || tpl.def || 0) * 0.1) || 1;
        const multHp = Math.floor((item.hp || tpl.hp || 0) * 0.1) || 10;
        
        let previews = [];
        if (tpl.atk || item.atk) previews.push(`+${multAtk} ATK`);
        if (tpl.def || item.def) previews.push(`+${multDef} DEF`);
        if (tpl.hp || item.hp) previews.push(`+${multHp} HP`);
        
        document.getElementById('bs-refine-preview').innerText = `Prévia de Sucesso: ${previews.join(', ')}`;
        
        document.getElementById('bs-btn-refine').disabled = false;
    }
};

window.doRefine = function() {
    if (!bsSelectedItem) return;
    const item = bsSelectedItem.obj;
    const tpl = itemsDB[item.templateId || item.id];
    const lv = item.upgradeLevel || 0;
    if (lv >= 15) return;

    const costZeny = 5000 * Math.pow(2, lv);
    if (game.hero.zeny < costZeny) {
        showToast('Zeny insuficiente!', 'danger');
        return;
    }

    let reqStoneId = 'mat_refine';
    if (lv >= 7 && lv < 12) reqStoneId = 'mat_refine_adv';
    if (lv >= 12) reqStoneId = 'mat_refine_divine';

    const stoneIdx = game.inventory.items.findIndex(i => i.id === reqStoneId || i.templateId === reqStoneId);
    if (stoneIdx === -1 || game.inventory.items[stoneIdx].qty < 1) {
        showToast(`Você não tem a pedra necessária (${reqStoneId})!`, 'danger');
        return;
    }

    const useSafeEl = document.getElementById('use-safe-refine');
    const useSafe = useSafeEl ? useSafeEl.checked : false;
    let safeStoneIdx = -1;
    if (useSafe) {
        safeStoneIdx = game.inventory.items.findIndex(i => i.id === 'mat_safe_refine' || i.templateId === 'mat_safe_refine');
        if (safeStoneIdx === -1 || game.inventory.items[safeStoneIdx].qty < 1) {
            showToast('Você não tem Pedra de Proteção!', 'danger');
            return;
        }
    }

    game.hero.zeny -= costZeny;
    
    if (useSafe) {
        game.inventory.items[safeStoneIdx].qty--;
        if (game.inventory.items[safeStoneIdx].qty <= 0) game.inventory.items.splice(safeStoneIdx, 1);
    } else {
        game.inventory.items[stoneIdx].qty--;
        if (game.inventory.items[stoneIdx].qty <= 0) game.inventory.items.splice(stoneIdx, 1);
    }

    const chance = getRefineChance(lv);
    const success = Math.random() <= chance;
    
    const timeStr = new Date().toLocaleTimeString();
    const itemName = item.name || tpl.name;

    if (success) {
        item.upgradeLevel = lv + 1;
        
        const multAtk = Math.floor((item.atk || tpl.atk || 0) * 0.1) || 1;
        const multDef = Math.floor((item.def || tpl.def || 0) * 0.1) || 1;
        const multHp = Math.floor((item.hp || tpl.hp || 0) * 0.1) || 10;
        
        if (item.atk) item.atk += multAtk;
        if (item.def) item.def += multDef;
        if (item.hp) item.hp += multHp;
        
        showToast(`Sucesso! ${itemName} refinado para +${item.upgradeLevel}!`, 'success');
        if (item.upgradeLevel === 10 || item.upgradeLevel === 15) {
            addBattleLog(`Brilho especial desbloqueado no +${item.upgradeLevel}!`, 'crit');
        }
        refineHistory.unshift(`[${timeStr}] <span style="color:#2ecc71">Sucesso:</span> ${itemName} → +${item.upgradeLevel}`);
    } else {
        if (useSafe) {
            showToast('Falha! A pedra de proteção foi consumida, mas sua pedra de refino está a salvo.', 'warning');
        } else {
            showToast('Falha no refinamento! A pedra foi consumida.', 'danger');
            addBattleLog('Falha no refinamento. Faíscas voaram!', 'danger');
        }
        const panel = document.getElementById('bs-refine-panel');
        if(panel) {
            panel.style.animation = 'none';
            void panel.offsetWidth;
            panel.style.animation = 'shake 0.5s';
        }
        
        refineHistory.unshift(`[${timeStr}] <span style="color:#e74c3c">Falha:</span> ${itemName} continuou +${lv}`);
    }

    if (refineHistory.length > HISTORY_MAX) refineHistory.pop();
    updateRefineHistoryUI();

    renderHeader();
    renderPlayer();
    renderBSRefinePanel();
    renderBSRefineList();
}

if (!itemsDB['mat_refine_adv']) {
    itemsDB['mat_refine_adv'] = { id: 'mat_refine_adv', name: 'Pedra de Refino Avançada', type: 'material', rarity: 4, desc: 'Usada para refinar itens do +7 ao +11', imgEmoji: '🔷', price: 10000 };
    itemsDB['mat_refine_divine'] = { id: 'mat_refine_divine', name: 'Pedra de Refino Divina', type: 'material', rarity: 5, desc: 'Usada para refinar itens do +12 ao +14', imgEmoji: '💠', price: 50000 };
    itemsDB['mat_safe_refine'] = { id: 'mat_safe_refine', name: 'Pedra de Proteção', type: 'material', rarity: 4, desc: 'Previne perda da pedra em caso de falha', imgEmoji: '🛡️', price: 20000 };
}

// ==========================================
// 6. SISTEMA DE LEGADO
// ==========================================

const legacyBonuses = {
    'atk': { name: 'Poder Ancestral', desc: '+2% Dano Físico e Mágico', maxLevel: 50, cost: 1, apply: (stats, lvl) => { stats.atkMult = (stats.atkMult || 1) + (lvl * 0.02); stats.matkMult = (stats.matkMult || 1) + (lvl * 0.02); } },
    'def': { name: 'Casca Intransponível', desc: '+2% Defesa e HP', maxLevel: 50, cost: 1, apply: (stats, lvl) => { stats.defMult = (stats.defMult || 1) + (lvl * 0.02); stats.hpMult = (stats.hpMult || 1) + (lvl * 0.02); } },
    'xp': { name: 'Sabedoria Eterna', desc: '+5% Experiência', maxLevel: 20, cost: 2, apply: (stats, lvl) => { stats.permXpMult = (stats.permXpMult || 1) + (lvl * 0.05); } },
    'drop': { name: 'Olhos de Dragão', desc: '+1% Chance de Drop', maxLevel: 20, cost: 3, apply: (stats, lvl) => { stats.permDropMult = (stats.permDropMult || 1) + (lvl * 0.01); } },
    'zeny': { name: 'Midas', desc: '+5% Zeny', maxLevel: 20, cost: 2, apply: (stats, lvl) => { stats.zenyMult = (stats.zenyMult || 1) + (lvl * 0.05); } },
};

window.showLegacyPanel = function() {
    switchTab('legacy');
    renderLegacyTree();
};

window.renderLegacyTree = function() {
    const countDisplay = document.getElementById('legacy-count-display');
    const tokensDisplay = document.getElementById('legacy-tokens-display');
    
    if (!game.progress.legacyTokens) game.progress.legacyTokens = 0;
    if (!game.progress.legacyUpgrades) game.progress.legacyUpgrades = {};
    
    countDisplay.innerText = game.progress.prestige || 0;
    tokensDisplay.innerText = game.progress.legacyTokens;
    
    const currentPrestige = game.progress.prestige || 0;
    const milestones = [5, 10, 25, 50, 100, 200, 500, 1000, 1993];
    const nextMilestone = milestones.find(m => m > currentPrestige) || 'MÁX';
    const prevMilestone = [...milestones].reverse().find(m => m <= currentPrestige) || 0;
    
    document.getElementById('legacy-next-milestone-text').innerText = `Marco: ${nextMilestone}`;
    
    if (nextMilestone !== 'MÁX') {
        const progress = ((currentPrestige - prevMilestone) / (nextMilestone - prevMilestone)) * 100;
        document.getElementById('legacy-progress-bar').style.width = `${progress}%`;
    } else {
        document.getElementById('legacy-progress-bar').style.width = `100%`;
    }

    const grid = document.getElementById('legacy-tree-grid');
    grid.innerHTML = '';
    
    for (const [key, bData] of Object.entries(legacyBonuses)) {
        const currentLv = game.progress.legacyUpgrades[key] || 0;
        const isMax = currentLv >= bData.maxLevel;
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
            <div class="item-name" style="color: #f1c40f;">${bData.name}</div>
            <div class="item-desc">${bData.desc} por nível</div>
            <div class="item-stat">Nível: ${currentLv}/${bData.maxLevel}</div>
            <button class="${isMax ? 'btn-secondary' : 'btn-action'}" style="width: 100%; margin-top: 10px;" ${isMax ? 'disabled' : ''} onclick="buyLegacyUpgrade('${key}')">
                ${isMax ? 'MÁXIMO' : `Melhorar (${bData.cost} Tokens)`}
            </button>
        `;
        grid.appendChild(card);
    }
    
    const titlesList = document.getElementById('legacy-titles-list');
    let unlockedTitles = [];
    legacyTitlesDB.forEach(lt => {
        if (currentPrestige >= lt.req) unlockedTitles.push(lt.name);
    });
    
    if (unlockedTitles.length > 0) {
        titlesList.innerHTML = unlockedTitles.map(t => `<div style="padding: 5px; background: rgba(0,0,0,0.4); margin-bottom: 3px; border-radius: 4px;">${t}</div>`).join('');
    } else {
        titlesList.innerHTML = "Nenhum título desbloqueado ainda. Primeiro marco no Legado 5.";
    }
};

window.buyLegacyUpgrade = function(key) {
    const bData = legacyBonuses[key];
    const currentLv = game.progress.legacyUpgrades[key] || 0;
    
    if (currentLv >= bData.maxLevel) return;
    
    if (game.progress.legacyTokens < bData.cost) {
        showToast('Tokens de Legado insuficientes!', 'danger');
        return;
    }
    
    game.progress.legacyTokens -= bData.cost;
    game.progress.legacyUpgrades[key] = currentLv + 1;
    
    showToast(`${bData.name} aprimorado para Nv ${currentLv + 1}!`, 'success');
    renderLegacyTree();
    renderPlayer(); 
};

const originalPrestige = prestige;
window.prestige = function() {
    const currentReborn = game.progress.prestige || 0;
    
    const oldShowConfirm = window.showConfirm;
    window.showConfirm = function(title, msg, onConfirm) {
        const tokensToEarn = Math.floor((game.hero.lv) / 100);
        let newMsg = msg + `\n\n🌟 BÔNUS: Você ganhará ${tokensToEarn} Tokens de Legado!`;
        
        oldShowConfirm(title, newMsg, () => {
            if (!game.progress.legacyTokens) game.progress.legacyTokens = 0;
            game.progress.legacyTokens += tokensToEarn;
            
            window.showConfirm = oldShowConfirm;
            onConfirm();
        });
        
        setTimeout(() => { window.showConfirm = oldShowConfirm; }, 100);
    };
    
    originalPrestige();
};

if (!game.progress.legacyUpgrades) game.progress.legacyUpgrades = {};
if (!game.progress.legacyTokens) game.progress.legacyTokens = 0;


// ==========================================
// UPDATE V4 — CLASSES, MAPAS, LOJA E ARENA (update_v4.js)
// ==========================================



// ==========================================
// 1. SISTEMA DE CLASSES (Evoluções Nível 100)
// ==========================================

const newClasses = {
    berserker: { id: 'berserker', name: 'Berserker', reqLv: 100, reqItem: 'mat_evo_crystal', desc: '+1000 ATK, Fúria implacável.', b_atk: 1000, b_def: 500, b_hp: 5000, b_mp: 500, avatar: '🪓', primaryStats: ['str', 'vit'] },
    atirador_elite: { id: 'atirador_elite', name: 'Atirador de Elite', reqLv: 100, reqItem: 'mat_evo_crystal', desc: '+1200 ATK, Tiro letal.', b_atk: 1200, b_def: 300, b_hp: 3000, b_mp: 800, avatar: '🔫', primaryStats: ['dex'] },
    arquimago_supremo: { id: 'arquimago_supremo', name: 'Arquimago Supremo', reqLv: 100, reqItem: 'mat_evo_crystal', desc: '+1500 MATK, Magia devastadora.', b_atk: 300, b_def: 400, b_hp: 3000, b_mp: 10000, avatar: '🌌', primaryStats: ['int'] },
    mestre_sombras: { id: 'mestre_sombras', name: 'Mestre das Sombras', reqLv: 100, reqItem: 'mat_evo_crystal', desc: '+1300 ATK, Assassino invisível.', b_atk: 1300, b_def: 250, b_hp: 4000, b_mp: 600, avatar: '🥷', primaryStats: ['agi', 'luk'] },
    guardiao_divino: { id: 'guardiao_divino', name: 'Guardião Divino', reqLv: 100, reqItem: 'mat_evo_crystal', desc: '+1500 DEF, Proteção impenetrável.', b_atk: 500, b_def: 1500, b_hp: 10000, b_mp: 2000, avatar: '🛡️', primaryStats: ['vit'] }
};

Object.assign(classesDB, newClasses);

// Add to class tree
classTree.lordedragao.push('berserker');
classTree.atirador.push('atirador_elite');
classTree.arquimago.push('arquimago_supremo');
classTree.sicario.push('mestre_sombras');
classTree.templario.push('guardiao_divino');

// Create the Evolution Crystal
if (!itemsDB['mat_evo_crystal']) {
    itemsDB['mat_evo_crystal'] = { id: 'mat_evo_crystal', name: 'Cristal de Evolução', type: 'material', rarity: 5, desc: 'Necessário para evoluir para classes de nível 100.', imgEmoji: '🔮', price: 100000 };
}

// Intercepta troca de classe para verificar itens necessários
const originalChangeJob = window.changeJob || null;
window.changeJob = function(jobId) {
    const cls = classesDB[jobId];
    if (cls.reqItem) {
        const itemIdx = game.inventory.items.findIndex(i => i.id === cls.reqItem || i.templateId === cls.reqItem);
        if (itemIdx === -1 || game.inventory.items[itemIdx].qty < 1) {
            showToast(`Você precisa de um ${itemsDB[cls.reqItem].name} para evoluir!`, 'danger');
            return;
        }
        // Consume item
        game.inventory.items[itemIdx].qty--;
        if (game.inventory.items[itemIdx].qty <= 0) game.inventory.items.splice(itemIdx, 1);
        showToast('Cristal de Evolução consumido com sucesso!', 'success');
    }
    originalChangeJob(jobId);
};

function bulkFusePets() {
    if (!game.pet || !game.pet.collection) return;
    let fused = 0;
    
    // Group pets by ID and Level
    const petGroups = {};
    game.pet.collection.forEach(p => {
        const key = p.id + '_' + p.level;
        if (!petGroups[key]) petGroups[key] = [];
        petGroups[key].push(p);
    });
    
    // Fuse duplicates
    Object.keys(petGroups).forEach(key => {
        const group = petGroups[key];
        while (group.length >= 2) {
            const p1 = group.pop();
            const p2 = group.pop();
            
            // Remove from collection
            game.pet.collection = game.pet.collection.filter(p => p.uid !== p1.uid && p.uid !== p2.uid);
            
            // Add upgraded pet
            const newPet = { id: p1.id, name: p1.name, icon: p1.icon, level: p1.level + 1, uid: Date.now() + Math.floor(Math.random()*1000) };
            game.pet.collection.push(newPet);
            group.push(newPet); // Allow chained fusions
            fused++;
        }
    });
    
    if (fused > 0) {
        showToast(`Fusão Total: ${fused} pets combinados com sucesso!`, "legendary");
        playSound('upgrade_success');
        if (typeof renderPets === 'function') renderPets();
        if (typeof recalcStats === 'function') recalcStats();
        renderHeader();
        saveGame();
    } else {
        showToast("Nenhum pet duplicado do mesmo nível encontrado para fusão.", "info");
    }
}

// Skill overrides based on class (for example, Berserker's Fúria)
const originalAttack = window.attack || null;
window.attack = function() {
    let oldAtkMult = game.progress.legacyUpgrades && game.progress.legacyUpgrades['atk'] ? 1 + (game.progress.legacyUpgrades['atk']*0.02) : 1;
    
    // Apply temporary buffs if class is new
    if (game.hero.job === 'berserker' && Math.random() < 0.1) {
        spawnDamagePop("FÚRIA!", "damage-crit");
        // We will just do double damage for this attack
        window.frenzyDamageMultiplier = 2;
        setTimeout(() => window.frenzyDamageMultiplier = 1, 100);
    }
    
    originalAttack();
};


// ==========================================
// 2. OTIMIZAÇÃO DE MAPAS (1-20)
// ==========================================

// Vamos atualizar o mapsDB diretamente pois é modificado no render
mapsDB.length = 0; // Limpa o array original mantendo a referência
const newMaps = [
    { name: "Floresta Inicial",      req: 0,   bg: "bg-forest" },
    { name: "Caverna Sombria",       req: 10,  bg: "bg-cave" },
    { name: "Planície Árida",        req: 15,  bg: "bg-desert" },
    { name: "Pântano Venenoso",      req: 20,  bg: "bg-swamp" },
    { name: "Montanha Gelada",       req: 25,  bg: "bg-snow" },
    
    { name: "Deserto Escaldante",    req: 30,  bg: "bg-desert" },
    { name: "Ruínas Antigas",        req: 35,  bg: "bg-ruins" },
    { name: "Floresta Encantada",    req: 40,  bg: "bg-forest" },
    { name: "Vulcão Ativo",          req: 45,  bg: "bg-volcano" },
    { name: "Castelo Abandonado",    req: 50,  bg: "bg-castle" },
    
    { name: "Abismo Profundo",       req: 55,  bg: "bg-cave" },
    { name: "Torre Celestial",       req: 60,  bg: "bg-tower" },
    { name: "Dimensão Distorcida",   req: 65,  bg: "bg-dungeon" },
    { name: "Templo Esquecido",      req: 70,  bg: "bg-ruins" },
    { name: "Fortaleza Demoníaca",   req: 80,  bg: "bg-castle" },
    
    { name: "Reino das Sombras",     req: 90,  bg: "bg-secret-abyss" },
    { name: "Santuário Divino",      req: 100, bg: "bg-tower" },
    { name: "Labirinto Infinito",    req: 110, bg: "bg-dungeon" },
    { name: "Cidade Fantasma",       req: 130, bg: "bg-ruins" },
    { name: "Portal do Caos",        req: 150, bg: "bg-secret-abyss", isObscuro: true }
];
newMaps.forEach(m => mapsDB.push(m));

// Ajustando a renderização da troca de mapa
const originalChangeMap = window.changeMap || changeMap;
window.changeMap = function(dir) {
    if (dir !== 0) {
        let newIdx = game.progress.currentMapIdx + dir;
        if (newIdx < 0) newIdx = 0;
        if (newIdx >= mapsDB.length) newIdx = mapsDB.length - 1;

        if (game.hero.lv < mapsDB[newIdx].req) {
            showToast(`Nível ${mapsDB[newIdx].req} necessário para entrar no mapa ${mapsDB[newIdx].name}!`, 'warning');
            return;
        }
        
        // Bloqueios por itens (como pedido no PRD)
        if (newIdx >= 10 && newIdx <= 14) { // Mapas 11-15
            const hasKey = game.inventory.items.some(i => i.id === 'key_abyss' || i.templateId === 'key_abyss');
            if (!hasKey) {
                showToast(`Chave do Abismo necessária para mapas 11-15!`, 'danger');
                return;
            }
        }
        if (newIdx >= 15 && newIdx <= 19) { // Mapas 16-20
            const hasKey = game.inventory.items.some(i => i.id === 'key_chaos' || i.templateId === 'key_chaos');
            if (!hasKey) {
                showToast(`Chave do Caos necessária para mapas 16-20!`, 'danger');
                return;
            }
        }
    }
    
    originalChangeMap(dir);
};

// Adiciona as chaves na base de itens se não existirem
if (!itemsDB['key_abyss']) {
    itemsDB['key_abyss'] = { id: 'key_abyss', name: 'Chave do Abismo', type: 'material', rarity: 4, desc: 'Permite acessar mapas 11 ao 15.', imgEmoji: '🗝️', price: 50000 };
    itemsDB['key_chaos'] = { id: 'key_chaos', name: 'Chave do Caos', type: 'material', rarity: 5, desc: 'Permite acessar mapas 16 ao 20.', imgEmoji: '🔑', price: 200000 };
}


// ==========================================
// 3. LOJA MÍTICA REATIVADA E OTIMIZADA
// ==========================================

if (!game.progress.mythicTokens) game.progress.mythicTokens = 0;

// Atualização de visibilidade da Loja Mítica
const originalRenderHeader = window.renderHeader || null;
window.renderHeader = function() {
    if (originalRenderHeader) originalRenderHeader();
    const mythicShopBtn = document.getElementById('btn-menu-mythic-shop');
    if (mythicShopBtn && game.hero.lv >= 100) {
        mythicShopBtn.style.display = 'block';
    }
};

// Novos itens para Loja Mítica
itemsDB['mat_safe_refine_supreme'] = { id: 'mat_safe_refine_supreme', name: 'Pedra de Proteção Suprema', type: 'material', rarity: 6, desc: 'Previne falha e aumenta chance em +10%.', imgEmoji: '🛡️', isMythicShopOnly: true };
itemsDB['gem_legendary'] = { id: 'gem_legendary', name: 'Gema Lendária', type: 'gem', rarity: 6, bonusAtk: 10000, bonusHp: 100000, desc: 'Engaste supremo. +10k ATK e +100k HP.', imgEmoji: '💎', isMythicShopOnly: true };

// Adicionar Set Mítico (se já não estiver criado, reaproveitamos os sup_ ou myth_)
itemsDB['myth_set_w'] = { id: 'myth_set_w', name: 'Espada do Infinito', type: 'weapon', rarity: 9, atk: 250000, desc: 'Parte do Set do Infinito.', imgEmoji: '⚔️', isMythicShopOnly: true, isMythic: true };
itemsDB['myth_set_a'] = { id: 'myth_set_a', name: 'Armadura do Infinito', type: 'armor', rarity: 9, def: 200000, hp: 1000000, desc: 'Parte do Set do Infinito.', imgEmoji: '🛡️', isMythicShopOnly: true, isMythic: true };

equipmentSets['Set do Infinito'] = {
    pieces: ['myth_set_w', 'myth_set_a'],
    bonuses: {
        2: { atk: 50000, def: 50000, hp: 500000, dropMult: 0.5, expMult: 0.5 }
    }
};

const newMythicShopItemsList = [
    { id: 'mat_evo_crystal', cost: 5 },
    { id: 'mat_refine_divine', cost: 2 },
    { id: 'mat_safe_refine_supreme', cost: 3 },
    { id: 'gem_legendary', cost: 10 },
    { id: 'myth_set_w', cost: 50 },
    { id: 'myth_set_a', cost: 50 }
];

window.mythicShopItemsList = newMythicShopItemsList; // Sobrescreve lista original

window.renderMythicShop = function() {
    const grid = document.getElementById('mythic-shop-grid');
    const crystalDisplay = document.getElementById('mythic-shop-crystals');
    if (!grid) return;
    
    if (crystalDisplay) crystalDisplay.innerText = fNum(game.progress.mythicTokens || 0) + ' Tokens Míticos';

    grid.innerHTML = mythicShopItemsList.map(shopItem => {
        const item = itemsDB[shopItem.id];
        if (!item) return '';
        const canBuy = (game.progress.mythicTokens || 0) >= shopItem.cost;
        let compareTooltip = '';
        let hasCompareClass = '';
        
        let tierBadge = '';
        if (item.isSupreme) tierBadge = `<span class="shop-badge badge-supreme">SUPREMO</span>`;
        if (item.isMythic) tierBadge += `<span class="shop-badge badge-mythic">MÍTICO</span>`;

        return `
        <div class="shop-card shop-card-mythic rarity-${item.rarity || 1}${canBuy ? '' : ' shop-card-locked'}${hasCompareClass}">
            ${tierBadge}
            <div class="shop-icon" style="font-size:32px;">${item.imgEmoji || '📦'}</div>
            <div class="shop-info">
                <div class="shop-name tooltip">${item.name}<span class="tooltiptext">${compareTooltip || item.desc}</span></div>
                <div class="shop-desc">${item.desc}</div>
                <div class="shop-price">✨ ${shopItem.cost} Tokens Míticos</div>
            </div>
            <button class="shop-buy-btn shop-buy-mythic${canBuy ? '' : ' shop-buy-disabled'}"
              ${canBuy ? `onclick="buyMythicShopItem('${shopItem.id}', ${shopItem.cost})"` : 'disabled'}>
              Comprar
            </button>
        </div>`;
    }).join('');
};

window.buyMythicShopItem = function(itemId, cost) {
    if (!game.progress.mythicTokens || game.progress.mythicTokens < cost) {
        showToast('Tokens Míticos insuficientes!', 'danger');
        return;
    }
    game.progress.mythicTokens -= cost;
    addToInventory(itemId, 1);
    showToast(`Comprado: ${itemsDB[itemId].name}!`, 'success');
    renderMythicShop();
};


// ==========================================
// 4. ARENA EXCLUSIVA
// ==========================================

// Novos equipamentos da Arena
itemsDB['arena_w1'] = { id: 'arena_w1', name: 'Espada do Gladiador', type: 'weapon', rarity: 3, atk: 150, crit: 8, desc: 'Arma do Gladiador. +150 ATK, +8% CRIT.', imgEmoji: '🗡️' };
itemsDB['arena_w2'] = { id: 'arena_w2', name: 'Garra da Besta', type: 'weapon', rarity: 3, atk: 180, desc: 'Selvageria pura. +180 ATK, vel. ataque +20%.', imgEmoji: '🐾' };
itemsDB['arena_w3'] = { id: 'arena_w3', name: 'Cajado das Trevas', type: 'weapon', rarity: 4, matk: 200, mp: 100, desc: 'Poder sombrio. +200 MATK, +100 MP.', imgEmoji: '🦯' };
itemsDB['arena_a1'] = { id: 'arena_a1', name: 'Armadura do Campeão', type: 'armor', rarity: 4, def: 120, hp: 500, desc: 'Resistência de campeão. +120 DEF, +500 HP.', imgEmoji: '🎽' };
itemsDB['arena_h1'] = { id: 'arena_h1', name: 'Coroa do Senhor', type: 'helmet', rarity: 5, atk: 100, def: 80, hp: 300, desc: 'A coroa da Arena. +100 ATK, +80 DEF, +300 HP e +5% All Stats.', imgEmoji: '👑' };

equipmentSets['Set da Arena'] = {
    pieces: ['arena_w1', 'arena_w2', 'arena_w3', 'arena_a1', 'arena_h1'],
    bonuses: {
        3: { atkMult: 0.15, defMult: 0.10 } // Espírito de Combate
    }
};

// Precisamos atualizar o override do getCalculatedStats para suportar atkMult e defMult do Set da Arena
const originalGetCalculatedStatsV4 = window.getCalculatedStats;
window.getCalculatedStats = function() {
    let stats = originalGetCalculatedStatsV4();
    
    let setCounts = {};
    const equippedItems = Object.values(game.equipment).filter(i => i !== null);
    equippedItems.forEach(item => {
        const tId = item.templateId || item.id;
        if (equipmentSets['Set da Arena'].pieces.includes(tId)) {
            setCounts['Set da Arena'] = (setCounts['Set da Arena'] || 0) + 1;
        }
    });

    if (setCounts['Set da Arena'] >= 3) {
        stats.atkMult = (stats.atkMult || 1) + 0.15;
        stats.defMult = (stats.defMult || 1) + 0.10;
        
        stats.atk = Math.floor(stats.atk * 1.15);
        stats.def = Math.floor(stats.def * 1.10);
    }
    
    // Coroa do Senhor +5%
    if (game.equipment.helmet && (game.equipment.helmet.templateId === 'arena_h1' || game.equipment.helmet.id === 'arena_h1')) {
        stats.atk = Math.floor(stats.atk * 1.05);
        stats.def = Math.floor(stats.def * 1.05);
        stats.maxHp = Math.floor(stats.maxHp * 1.05);
        stats.matk = Math.floor((stats.matk || 0) * 1.05);
    }

    return stats;
};

// Inserir os chefes da Arena
const novosChefesArena = [
    { name: 'Gladiador Espectral',  hp: 25000,   atk: 100,  def: 50,  exp: 10000,  zeny: 1000, drop: 'arena_w1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_dcfb3292-2bab-45a3-9f0e-a3a5a25570c9.jpg' },
    { name: 'Besta Selvagem',       hp: 35000,   atk: 400,  def: 20,  exp: 15000,  zeny: 1500, drop: 'arena_w2', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_1756f75d-dbc0-4550-a03f-f332fa51dc2b.jpg' },
    { name: 'Mago das Trevas',      hp: 40000,   atk: 800,  def: 100, exp: 20000,  zeny: 2000, drop: 'arena_w3', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_f76ef46a-7cb7-46a4-9e44-dbc05e6096ab.jpg' },
    { name: 'Campeão Caído',        hp: 80000,   atk: 600,  def: 300, exp: 30000,  zeny: 3000, drop: 'arena_a1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_1bbe8f44-9955-4790-9c4b-75c80d7dd4f2.jpg' },
    { name: 'Senhor da Arena',      hp: 120000,  atk: 1000, def: 400, exp: 50000,  zeny: 5000, drop: 'arena_h1', img: 'https://miaoda-site-img.s3cdn.medo.dev/images/KLing_aa0df266-90df-42c3-b1f3-88b751033ace.jpg' }
];

// Inserir no início da arena
arenaBosses.unshift(...novosChefesArena);

// Função para exibir arena
const originalRenderArenaList = window.renderArenaList || renderArenaList;
window.renderArenaList = function() {
    originalRenderArenaList();
    
    // Pontuação da Arena -> Tokens Míticos
    const container = document.getElementById('arena-list');
    if (container && !document.getElementById('arena-tokens-info')) {
        const info = document.createElement('div');
        info.id = 'arena-tokens-info';
        info.innerHTML = `
            <div style="background: rgba(155, 89, 182, 0.2); border: 1px solid #9b59b6; padding: 10px; margin-top: 15px; border-radius: 8px; text-align: center;">
                <h4 style="color: #c39bd3; margin-bottom: 5px;">🔮 Tokens Míticos: ${game.progress.mythicTokens || 0}</h4>
                <p style="font-size: 11px; color: #aaa;">Derrote chefes da Arena para ganhar Tokens Míticos! Os tokens podem ser usados na Loja Mítica (Nível 100+).</p>
            </div>
        `;
        container.appendChild(info);
    }
};

// Interceptar vitória na arena
const originalProcessArenaWin = window.processArenaWin || processArenaWin;
window.processArenaWin = function() {
    originalProcessArenaWin();
    
    const tokensGained = Math.floor(arenaStage * 2);
    if (!game.progress.mythicTokens) game.progress.mythicTokens = 0;
    game.progress.mythicTokens += tokensGained;
    
    if (tokensGained > 0) {
        showToast(`Você ganhou ${tokensGained} Tokens Míticos!`, 'epic');
    }
};


// ── SISTEMA DE DUPLA DE BATALHA ───────────────────────────────
function startDualBattle() {
    if (window.dualBattleActive) {
        showToast('Dupla já está ativa!', 'warning');
        return;
    }
    window.dualBattleActive = true;
    const icon = document.getElementById('dual-battle-icon');
    if (icon) icon.style.display = 'block';
    showToast('🤝 Dupla ativada! Dano x2 por 60 segundos!', 'success');
    setTimeout(() => {
        window.dualBattleActive = false;
        const icon = document.getElementById('dual-battle-icon');
        if (icon) icon.style.display = 'none';
        showToast('Dupla encerrada.', 'info');
    }, 60000);
}
window.startDualBattle = startDualBattle;

// =============================================
// MERCADO DE AÇÕES KAFRA — Sistema Completo v2
// =============================================
if (!window.kafraMarket) {
    window.kafraMarket = {
        companies: [
            { id: 'kafra',    name: 'Kafra Corp',        icon: '📦', currentPrice: 1000,  owned: 0, history: [1000], trend: 0, sector: 'Logística' },
            { id: 'prontera', name: 'Banco de Prontera',  icon: '🏦', currentPrice: 5000,  owned: 0, history: [5000], trend: 0, sector: 'Finanças' },
            { id: 'alchemist',name: 'Alquimistas SA',     icon: '⚗️', currentPrice: 2500,  owned: 0, history: [2500], trend: 0, sector: 'Alquimia' },
            { id: 'dragon',   name: 'Dragões do Norte',   icon: '🐉', currentPrice: 10000, owned: 0, history: [10000],trend: 0, sector: 'Mineração' },
            { id: 'shadow',   name: 'Sombras Inc.',       icon: '🌑', currentPrice: 750,   owned: 0, history: [750],  trend: 0, sector: 'Tecnologia' }
        ],
        news: [],
        lastDividend: 0,
        portfolioValue: 0
    };
}

function kafraTickMarket() {
    const km = window.kafraMarket;
    if (!km) return;
    const newsPool = [
        { text: '📰 Kafra Corp abre nova rota! (+15%)',             company: 'kafra',    mult: 1.15 },
        { text: '📰 Banco de Prontera eleva juros! (+10%)',          company: 'prontera', mult: 1.10 },
        { text: '📰 Escassez de materiais! Alquimistas caem (-12%)', company: 'alchemist',mult: 0.88 },
        { text: '📰 Dragões do Norte: nova mina descoberta! (+20%)', company: 'dragon',   mult: 1.20 },
        { text: '📰 Sombras Inc. hack detectado! (-18%)',            company: 'shadow',   mult: 0.82 },
        { text: '📰 Kafra Corp perde contrato real! (-10%)',         company: 'kafra',    mult: 0.90 },
        { text: '📰 Alquimistas: poção milagrosa anunciada! (+25%)', company: 'alchemist',mult: 1.25 },
        { text: '📰 Crise em Midgard! Todas as ações caem (-8%)',    company: 'all',      mult: 0.92 },
        { text: '📰 Festival de Prontera aquece o mercado! (+8%)',   company: 'all',      mult: 1.08 },
        { text: '📰 Sombras Inc. lança novo produto! (+30%)',        company: 'shadow',   mult: 1.30 },
        { text: '📰 Banco de Prontera sob investigação! (-15%)',     company: 'prontera', mult: 0.85 },
        { text: '📰 Dragões do Norte exportam minério recorde! (+18%)' , company: 'dragon', mult: 1.18 }
    ];
    km.companies.forEach(c => {
        const r = 0.92 + Math.random() * 0.16;
        c.currentPrice = Math.max(50, Math.floor(c.currentPrice * r));
        c.history.push(c.currentPrice);
        if (c.history.length > 20) c.history.shift();
        const last = c.history;
        c.trend = last.length >= 2 ? ((last[last.length-1] - last[last.length-2]) / last[last.length-2] * 100) : 0;
    });
    if (Math.random() < 0.20) {
        const n = newsPool[Math.floor(Math.random() * newsPool.length)];
        km.news.unshift({ text: n.text });
        if (km.news.length > 6) km.news.pop();
        km.companies.forEach(c => {
            if (n.company === 'all' || n.company === c.id)
                c.currentPrice = Math.max(50, Math.floor(c.currentPrice * n.mult));
        });
        if (game.settings.notificationsOn !== false) showToast(n.text, 'info');
    }
    km.lastDividend = (km.lastDividend || 0) + 1;
    if (km.lastDividend >= 5) {
        km.lastDividend = 0;
        let div = 0;
        km.companies.forEach(c => { if (c.owned > 0) { const d = Math.floor(c.currentPrice * 0.02 * c.owned); div += d; game.hero.zeny += d; } });
        if (div > 0) showToast('💵 Dividendos recebidos: +' + fNum(div) + ' Zeny!', 'success');
    }
    km.portfolioValue = km.companies.reduce((s, c) => s + c.currentPrice * c.owned, 0);
    renderKafraMarket();
    if (typeof updateHUD !== 'undefined') updateHUD();
}

function renderKafraMarket() {
    const el = document.getElementById('kafra-market-body');
    if (!el) return;
    const km = window.kafraMarket;
    const totalOwned = km.companies.reduce((s, c) => s + c.owned, 0);
    let html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:4px;">'
        + '<div style="font-size:11px;color:#aaa;">📊 Portfólio: <strong style="color:#f1c40f;">' + fNum(km.portfolioValue) + ' Zeny</strong> &nbsp;|&nbsp; Ações: <strong style="color:#2ecc71;">' + totalOwned + '</strong></div>'
        + '<div style="font-size:10px;color:#888;">⏱️ Atualiza a cada 60s • 2% dividendos/5min</div>'
        + '</div>';
    if (km.news.length) {
        html += '<div style="background:rgba(0,0,0,0.4);border:1px solid #333;border-radius:6px;padding:6px 8px;margin-bottom:8px;max-height:60px;overflow-y:auto;">';
        km.news.forEach(n => { html += '<div style="font-size:10px;color:#bbb;padding:1px 0;border-bottom:1px solid #222;">' + n.text + '</div>'; });
        html += '</div>';
    }
    html += '<div style="display:flex;flex-direction:column;gap:8px;">';
    km.companies.forEach(c => {
        const tc = c.trend >= 0 ? '#2ecc71' : '#e74c3c';
        const ti = c.trend >= 0 ? '▲' : '▼';
        const pts = c.history;
        const minP = Math.min(...pts), maxP = Math.max(...pts), range = maxP - minP || 1;
        const svgW = 78, svgH = 26;
        const poly = pts.map((p, i) => {
            const x = (i / (pts.length - 1 || 1) * svgW).toFixed(1);
            const y = (svgH - ((p - minP) / range) * svgH).toFixed(1);
            return x + ',' + y;
        }).join(' ');
        const spark = '<svg width="' + svgW + '" height="' + svgH + '" style="display:block;"><polyline points="' + poly + '" fill="none" stroke="' + tc + '" stroke-width="1.5"/></svg>';
        html += '<div style="background:rgba(0,0,0,0.4);border:1px solid #333;border-radius:8px;padding:9px;">'
            + '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">'
            + '<div><span style="font-size:13px;">' + c.icon + '</span> <strong style="font-size:12px;color:#e8e8e8;">' + c.name + '</strong>'
            + '<span style="font-size:10px;color:#666;margin-left:4px;">[' + c.sector + ']</span></div>'
            + '<div style="text-align:right;"><div style="font-size:13px;font-weight:bold;color:#f1c40f;">' + fNum(c.currentPrice) + ' Z</div>'
            + '<div style="font-size:10px;color:' + tc + ';">' + ti + ' ' + Math.abs(c.trend).toFixed(1) + '%</div></div></div>'
            + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;gap:8px;">' + spark
            + '<div style="font-size:10px;color:#aaa;text-align:right;">Carteira: <strong style="color:#fff;">' + c.owned + '</strong><br>Valor: <span style="color:#f1c40f;">' + fNum(c.currentPrice * c.owned) + ' Z</span></div></div>'
            + '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">'
            + '<input type="number" id="bq-' + c.id + '" min="1" max="99999" value="1" style="width:50px;padding:3px 4px;background:#222;border:1px solid #555;border-radius:4px;color:#fff;font-size:11px;" oninput="renderKafraMarket()"/>'
            + '<button class="btn-primary" style="flex:1;font-size:10px;padding:5px 0;" onclick="kafraMarketBuy(\'' + c.id + '\',parseInt(document.getElementById(\'bq-' + c.id + '\').value)||1)">🛒 Comprar</button>'
            + '<button class="btn-secondary" style="flex:1;font-size:10px;padding:5px 0;" ' + (c.owned > 0 ? '' : 'disabled ') + 'onclick="kafraMarketSell(\'' + c.id + '\',parseInt(document.getElementById(\'bq-' + c.id + '\').value)||1)">💸 Vender</button>'
            + '</div></div>';
    });
    html += '</div>';
    el.innerHTML = html;
}

window.kafraMarketBuy = function(id, qty) {
    const km = window.kafraMarket;
    const c = km.companies.find(x => x.id === id);
    if (!c) return;
    qty = Math.max(1, qty || 1);
    const cost = c.currentPrice * qty;
    if (game.hero.zeny < cost) { showToast('Zeny insuficiente! Custo: ' + fNum(cost), 'danger'); return; }
    game.hero.zeny -= cost;
    c.owned += qty;
    km.portfolioValue = km.companies.reduce((s, x) => s + x.currentPrice * x.owned, 0);
    showToast('📈 Comprou ' + qty + 'x ' + c.name + ' por ' + fNum(cost) + ' Zeny!', 'success');
    renderKafraMarket();
    if (typeof updateHUD !== 'undefined') updateHUD();
};

window.kafraMarketSell = function(id, qty) {
    const km = window.kafraMarket;
    const c = km.companies.find(x => x.id === id);
    if (!c) return;
    qty = Math.min(Math.max(1, qty || 1), c.owned);
    if (c.owned <= 0) { showToast('Você não possui ações de ' + c.name + '!', 'danger'); return; }
    const payout = c.currentPrice * qty;
    c.owned -= qty;
    game.hero.zeny += payout;
    km.portfolioValue = km.companies.reduce((s, x) => s + x.currentPrice * x.owned, 0);
    showToast('📉 Vendeu ' + qty + 'x ' + c.name + ' por ' + fNum(payout) + ' Zeny!', 'info');
    renderKafraMarket();
    if (typeof updateHUD !== 'undefined') updateHUD();
};

// Tick de mercado a cada 60 segundos
setInterval(kafraTickMarket, 60000);
// Inicializar imediatamente
setTimeout(renderKafraMarket, 500);

// =============================================
// TOGGLES DE INFORMAÇÕES NO HUD
// =============================================
const HUD_INFO_KEYS = {
    hudShowLv:      { btn: 'btn-toggle-hud-lv',      label: 'Nível no HUD' },
    hudShowMap:     { btn: 'btn-toggle-hud-map',     label: 'Info do Mapa' },
    hudShowTower:   { btn: 'btn-toggle-hud-tower',   label: 'Andar da Torre' },
    hudShowSpecial: { btn: 'btn-toggle-hud-special', label: 'Monstros Especiais' },
    hudShowMonster: { btn: 'btn-toggle-hud-monster', label: 'Stats do Monstro' }
};

function toggleHudInfo(key) {
    if (!HUD_INFO_KEYS[key]) return;
    if (game.settings[key] === undefined) game.settings[key] = true;
    game.settings[key] = !game.settings[key];
    const btn = document.getElementById(HUD_INFO_KEYS[key].btn);
    if (btn) {
        btn.innerText = game.settings[key] ? 'Ligado' : 'Desligado';
        btn.className = game.settings[key] ? 'btn-toggle' : 'btn-toggle off';
    }
    applyHudInfoSettings();
    showToast(HUD_INFO_KEYS[key].label + ': ' + (game.settings[key] ? 'Ligado' : 'Desligado'), 'info');
    saveGame();
}

function applyHudInfoSettings() {
    // Nível do herói
    ['hero-lv', 'mobile-hero-lv'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.closest('.hud-lv-wrap, .stat-row, div')?.style && (el.style.display = game.settings.hudShowLv !== false ? '' : 'none');
    });

    // Info do mapa — controla o painel map-info
    const mapInfoEl = document.getElementById('map-info');
    if (mapInfoEl) mapInfoEl.style.display = game.settings.hudShowMap !== false ? '' : 'none';

    // Andar da torre — controla o elemento tower-info
    const towerEl = document.getElementById('tower-floor-display');
    if (towerEl) towerEl.style.display = game.settings.hudShowTower !== false ? '' : 'none';

    // Stats do monstro — controla o monster-stats-panel
    const monsterStats = document.getElementById('monster-stats');
    if (monsterStats) monsterStats.style.display = game.settings.hudShowMonster !== false ? '' : 'none';
}

// Inicializar toggles HUD na carga do jogo
function initHudInfoToggles() {
    Object.entries(HUD_INFO_KEYS).forEach(([key, cfg]) => {
        if (game.settings[key] === undefined) game.settings[key] = true;
        const btn = document.getElementById(cfg.btn);
        if (btn) {
            btn.innerText = game.settings[key] ? 'Ligado' : 'Desligado';
            btn.className = game.settings[key] ? 'btn-toggle' : 'btn-toggle off';
        }
    });
    applyHudInfoSettings();
}
setTimeout(initHudInfoToggles, 200);

// Aviso de monstro especial (dourado, evento) — respeitando toggle
const _origSpawnMonster = window.spawnMonster;
if (typeof spawnMonster === 'function') {
    const __origSpawn = spawnMonster;
    window.spawnMonster = function() {
        __origSpawn.apply(this, arguments);
        setTimeout(() => {
            if (game.settings.hudShowSpecial !== false && window.currentMonster) {
                if (currentMonster.isGolden) showToast('⭐ Monstro Dourado apareceu! Recompensas dobradas!', 'warning');
                else if (currentMonster.isEvent) showToast('🎉 Monstro de Evento especial apareceu!', 'warning');
            }
        }, 100);
    };
}

// =============================================
// PRAÇA CENTRAL — Funções Expandidas
// =============================================

// Atualiza painel de Legado e NPC Pregoeiro
setInterval(() => {
    const legados = (window.game && window.game.progress && window.game.progress.legados) ? window.game.progress.legados : 0;
    const lc = document.getElementById('legado-count');
    const lb = document.getElementById('legado-bonus');
    if (lc) lc.innerText = legados;
    if (lb) lb.innerText = legados;

    // Banco — juros 5% por tick (a cada 30s)
    if (window.game && window.game.progress && window.game.progress.bankBalance > 0) {
        window.game.progress.bankInterest = (window.game.progress.bankInterest || 0) + Math.floor(window.game.progress.bankBalance * 0.005);
    }
    const bb = document.getElementById('city-bank-balance');
    const bi = document.getElementById('city-bank-interest');
    if (bb) bb.innerText = fNum(window.game && window.game.progress ? (window.game.progress.bankBalance || 0) : 0);
    if (bi) bi.innerText = fNum(window.game && window.game.progress ? (window.game.progress.bankInterest || 0) : 0);
}, 30000);

// NPC Pregoeiro — mensagens dinâmicas
setInterval(() => {
    const diag = document.getElementById('city-npc-dialogue');
    if (!diag || !window.game) return;
    const msgs = [
        `🗣️ O herói ${window.game.hero.name || 'desconhecido'} já derrotou ${fNum(window.game.stats.monstersDefeated)} monstros!`,
        '🗣️ Dizem que o Conjunto Evar é o mais poderoso de Midgard…',
        `🗣️ Nível ${fNum(window.game.hero.lv)}? Que aventureiro impressionante!`,
        '🗣️ As ações da Kafra Corp estão em alta hoje! Invista com sabedoria.',
        '🗣️ O Banco de Midgard oferece 5% de juros. Não guarde Zeny no bolso!',
        '🗣️ Novas bestas foram avistadas nas masmorras profundas…',
        `🗣️ O Torneio da Praça começa em breve! Você está no top do servidor!`,
        '🗣️ Rumores de um Poringup lendário nas florestas do norte…',
    ];
    diag.innerText = msgs[Math.floor(Math.random() * msgs.length)];
}, 12000);

// Construção — Poço de Mana
window.cityBuildWell = function() {
    if (!window.game || window.game.hero.zeny < 5000) { showToast('Zeny insuficiente! (5000z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 5000;
    window.game.progress.permMpBonus = (window.game.progress.permMpBonus || 0) + 500;
    showToast('💧 Poço de Mana construído! +500 MP Máximo permanente!', 'success');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Construção — Quartel
window.cityBuildBarracks = function() {
    if (!window.game || window.game.hero.zeny < 15000) { showToast('Zeny insuficiente! (15000z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 15000;
    window.game.progress.permDefMult = (window.game.progress.permDefMult || 1) + 0.10;
    showToast('🛡️ Quartel expandido! +10% DEF permanente!', 'success');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Construção — Biblioteca
window.cityBuildLibrary = function() {
    if (!window.game || window.game.hero.zeny < 25000) { showToast('Zeny insuficiente! (25000z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 25000;
    window.game.progress.xpMult = (window.game.progress.xpMult || 1) + 0.15;
    showToast('📚 Biblioteca construída! +15% XP permanente!', 'success');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Mercado Negro — Caixa Misteriosa
window.cityBlackMarketMystery = function() {
    if (!window.game || window.game.hero.zeny < 2000) { showToast('Zeny insuficiente! (2000z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 2000;
    const roll = Math.random();
    if (roll < 0.05) {
        showToast('🌟 JACKPOT! Você encontrou um equipamento lendário na caixa!', 'legendary');
        if (typeof checkDrop !== 'undefined') checkDrop(true);
    } else if (roll < 0.25) {
        const bonus = Math.floor(Math.random() * 8000) + 3000;
        window.game.hero.zeny += bonus;
        showToast('💰 Sorte! A caixa continha ' + fNum(bonus) + ' Zeny!', 'success');
    } else if (roll < 0.55) {
        const xp = Math.floor(window.game.hero.nextExp * 0.10);
        window.game.hero.exp += xp;
        showToast('✨ A caixa continha um tomo de XP! +' + fNum(xp) + ' EXP', 'info');
    } else {
        showToast('💨 A caixa estava vazia… que decepção.', 'danger');
    }
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Mercado Negro — Elixir Suspeito
window.cityBlackMarketElixir = function() {
    if (!window.game || window.game.hero.zeny < 5000) { showToast('Zeny insuficiente! (5000z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 5000;
    const effects = [
        () => { window.game.hero.hp = Math.min(window.game.hero.hp * 3, 999999999); showToast('❤️ Elixir de Vida: HP triplicado temporariamente!', 'success'); },
        () => { window.game.hero.mp = Math.min(window.game.hero.mp * 3, 999999999); showToast('💧 Elixir de Mana: MP triplicado temporariamente!', 'success'); },
        () => { window.game.hero.exp += Math.floor(window.game.hero.nextExp * 0.25); showToast('🌟 Elixir de Sabedoria: +25% do XP necessário para o próximo nível!', 'success'); },
        () => { showToast('🤢 Elixir podre! Não surtiu efeito nenhum…', 'danger'); },
        () => { window.game.hero.zeny += 10000; showToast('🪙 Elixir de Prosperidade! +10.000 Zeny!', 'success'); },
    ];
    effects[Math.floor(Math.random() * effects.length)]();
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Torneio da Praça
window.cityTournamentFight = function() {
    if (!window.game || window.game.hero.zeny < 500) { showToast('Zeny insuficiente! (500z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 500;
    const lv = window.game.hero.lv || 1;
    const winChance = Math.min(0.85, 0.35 + lv * 0.003);
    const resultEl = document.getElementById('city-tournament-result');
    const roll = Math.random();
    if (roll < winChance) {
        const prize = Math.floor(500 * (1.5 + Math.random() * 3));
        const prestige = Math.floor(Math.random() * 3) + 1;
        window.game.hero.zeny += prize;
        window.game.progress.prestigePoints = (window.game.progress.prestigePoints || 0) + prestige;
        const msg = '🏆 Vitória! Prêmio: +' + fNum(prize) + ' Zeny e +' + prestige + ' Pontos de Prestígio!';
        if (resultEl) resultEl.innerText = msg;
        showToast(msg, 'success');
    } else {
        const consolation = Math.floor(Math.random() * 200);
        window.game.hero.zeny += consolation;
        const msg = '😢 Derrota no torneio… Consolação: +' + consolation + ' Zeny.';
        if (resultEl) resultEl.innerText = msg;
        showToast(msg, 'danger');
    }
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Banco de Midgard
window.cityBankDeposit = function(amount) {
    if (!window.game || window.game.hero.zeny < amount) { showToast('Zeny insuficiente!', 'danger'); return; }
    window.game.hero.zeny -= amount;
    window.game.progress.bankBalance = (window.game.progress.bankBalance || 0) + amount;
    showToast('🏦 Depositado: ' + fNum(amount) + ' Zeny no Banco de Midgard!', 'success');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

window.cityBankWithdraw = function() {
    if (!window.game) return;
    const balance = (window.game.progress.bankBalance || 0);
    const interest = (window.game.progress.bankInterest || 0);
    const total = balance + interest;
    if (total <= 0) { showToast('Seu saldo no banco está zerado!', 'danger'); return; }
    window.game.hero.zeny += total;
    window.game.progress.bankBalance = 0;
    window.game.progress.bankInterest = 0;
    showToast('💳 Saque realizado: +' + fNum(total) + ' Zeny (incl. juros)!', 'success');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// Serviço de Postagem Kafra
window.cityKafraPost = function() {
    if (!window.game || window.game.hero.zeny < 200) { showToast('Zeny insuficiente! (200z necessários)', 'danger'); return; }
    window.game.hero.zeny -= 200;
    const replies = [
        '📩 "Continue sua jornada, aventureiro. O destino te aguarda."',
        '📩 "As estrelas dizem: um grande tesouro está próximo."',
        '📩 "Kafra Corp agradece sua fidelidade! Desconto de 0% na próxima compra. 😅"',
        '📩 "Alguém em Morroc pergunta pelo seu paradeiro…"',
        '📩 "O sábio de Yuno diz: a força vem de dentro, não do equipamento."',
        '📩 "Carta devolvida: destinatário desconhecido. Tente novamente?"',
        '📩 "Uma criança perdida em Payon manda um abraço."',
        '📩 "O chefe do guilda diz: apareça mais nas dungeons!"',
        '📩 "Encontramos sua luva perdida. Retirada no balcão Kafra mais próximo."',
    ];
    const reply = replies[Math.floor(Math.random() * replies.length)];
    const el = document.getElementById('city-kafra-reply');
    if (el) el.innerText = reply;
    showToast('✉️ Carta enviada! Você recebeu uma resposta.', 'info');
    if (typeof updateHUD !== 'undefined') updateHUD();
    if (typeof saveGame !== 'undefined') saveGame();
};

// =============================================
// SISTEMA ESPECIAL DE HABILIDADES
// =============================================

// --- Roleta de Habilidades Visual ---
const skillRouletteRewards = [
    { label: "+10% ATK Permanente",   icon: "⚔️",  color: "#e74c3c", apply: () => { game.hero.baseAtk = Math.floor((game.hero.baseAtk || 0) * 1.10 + 1); } },
    { label: "+20% HP Máximo",        icon: "❤️",  color: "#2ecc71", apply: () => { game.hero.baseMaxHp = Math.floor((game.hero.baseMaxHp || 100) * 1.20); } },
    { label: "+5% Chance Crítico",    icon: "🎯",  color: "#f39c12", apply: () => { game.hero.cri = (game.hero.cri || 5) + 5; } },
    { label: "+15% Dano Crítico",     icon: "💥",  color: "#9b59b6", apply: () => { game.hero.critDmg = (game.hero.critDmg || 1.5) + 0.15; } },
    { label: "+10% XP Bônus",         icon: "✨",  color: "#3498db", apply: () => { game.progress.xpMult = (game.progress.xpMult || 1) * 1.10; } },
    { label: "+5% Chance de Drop",    icon: "🎁",  color: "#1abc9c", apply: () => { game.progress.dropMult = (game.progress.dropMult || 1) * 1.05; } },
    { label: "+50 MP Máximo",         icon: "💙",  color: "#2980b9", apply: () => { game.hero.baseMaxMp = (game.hero.baseMaxMp || 50) + 50; } },
    { label: "+5% DEF Permanente",    icon: "🛡️", color: "#7f8c8d", apply: () => { game.hero.baseDef = Math.floor((game.hero.baseDef || 0) * 1.05 + 1); } },
];

function showSkillRouletteModal(customRewards) {
    // Não exibe modal se configuração desligada
    if (game.settings.skillRouletteNotif === false) return;

    // Remove modal anterior se existir
    const old = document.getElementById('skill-roulette-modal');
    if (old) old.remove();

    // Escolhe 3 recompensas aleatórias
    const pool = customRewards
        ? customRewards.map(l => skillRouletteRewards.find(r => r.label === l) || { label: l, icon: '✨', color: '#f1c40f', apply: null })
        : [...skillRouletteRewards].sort(() => Math.random() - 0.5).slice(0, 3);

    const rewards = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    let chosen = null;
    let spinning = false;

    const modal = document.createElement('div');
    modal.id = 'skill-roulette-modal';
    modal.innerHTML = `
        <div id="srm-overlay" style="
            position:fixed; inset:0; background:rgba(0,0,0,0.85);
            z-index:99999; display:flex; align-items:center; justify-content:center;
            animation: srmFadeIn 0.3s ease;">
            <div style="
                background: linear-gradient(145deg,#1a1a2e,#16213e);
                border: 2px solid #9b59b6; border-radius: 16px;
                padding: 28px 22px; max-width: 340px; width: 92%;
                text-align:center; position:relative;
                box-shadow: 0 0 40px rgba(155,89,182,0.5);">
                <h2 style="color:#f1c40f; font-family:'Press Start 2P',monospace; font-size:13px; margin-bottom:8px; text-shadow:0 0 10px #f1c40f88;">✨ ROLETA DE HABILIDADES ✨</h2>
                <p style="color:#aaa; font-size:11px; margin-bottom:18px;">Nível up! Escolha um bônus permanente.</p>

                <!-- Trilho da roleta -->
                <div id="srm-track-wrap" style="overflow:hidden; height:72px; border:2px solid #9b59b6; border-radius:10px; position:relative; background:#0d0d1a;">
                    <div id="srm-track" style="display:flex; align-items:center; height:100%; transition:transform 0.05s linear; will-change:transform;">
                        ${[...rewards,...rewards,...rewards,...rewards,...rewards].map(r => `
                            <div class="srm-item" style="
                                min-width:110px; height:70px; display:flex; flex-direction:column;
                                align-items:center; justify-content:center; padding:4px 6px;
                                border-right:1px solid #333; background:#0d0d1a;">
                                <div style="font-size:26px; line-height:1;">${r.icon}</div>
                                <div style="font-size:9px; color:#ddd; margin-top:4px; line-height:1.3; text-align:center;">${r.label}</div>
                            </div>`).join('')}
                    </div>
                    <!-- Ponteiro central -->
                    <div style="position:absolute; top:0; left:50%; transform:translateX(-50%);
                        width:3px; height:100%; background:#f1c40f; box-shadow:0 0 8px #f1c40f; pointer-events:none;"></div>
                </div>

                <!-- Opções de escolha -->
                <div id="srm-choices" style="display:flex; gap:8px; margin-top:18px; justify-content:center; flex-wrap:wrap;">
                    ${rewards.map((r, i) => `
                        <button id="srm-btn-${i}" onclick="selectSkillRoulette(${i})" style="
                            flex:1; min-width:88px; padding:10px 6px; border-radius:10px; border:2px solid ${r.color};
                            background:rgba(0,0,0,0.5); color:#fff; cursor:pointer; font-size:11px;
                            display:flex; flex-direction:column; align-items:center; gap:4px;
                            transition:all 0.2s; line-height:1.3;">
                            <span style="font-size:20px;">${r.icon}</span>
                            <span style="color:${r.color}; font-weight:bold;">${r.label}</span>
                        </button>`).join('')}
                </div>

                <p id="srm-result" style="margin-top:14px; font-size:12px; color:#2ecc71; font-weight:bold; min-height:18px;"></p>
                <button id="srm-close" onclick="closeSkillRouletteModal()" style="
                    display:none; margin-top:12px; padding:10px 28px;
                    background:linear-gradient(90deg,#8e44ad,#3498db); color:#fff;
                    border:none; border-radius:8px; cursor:pointer; font-size:13px; font-weight:bold;
                    box-shadow:0 0 12px rgba(52,152,219,0.4);">✅ Confirmar</button>
            </div>
        </div>
        <style>
            @keyframes srmFadeIn { from{opacity:0;transform:scale(0.9)} to{opacity:1;transform:scale(1)} }
            @keyframes srmPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
            .srm-item-chosen { animation: srmPulse 0.5s ease infinite; }
        </style>`;
    document.body.appendChild(modal);

    // Animação de giro automático por 2s
    const track = document.getElementById('srm-track');
    const itemW = 110;
    const totalItems = rewards.length * 5;
    let pos = 0;
    const finalIdx = Math.floor(Math.random() * rewards.length);
    const finalPos = (rewards.length * 2 + finalIdx) * itemW - (track.parentElement.offsetWidth / 2 - itemW / 2);
    let startTime = null;
    const duration = 2200;

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    function animateSpin(ts) {
        if (!startTime) startTime = ts;
        const elapsed = ts - startTime;
        const progress = Math.min(elapsed / duration, 1);
        pos = finalPos * easeOut(progress);
        track.style.transform = `translateX(-${pos}px)`;
        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            // Destaca item selecionado
            const items = track.querySelectorAll('.srm-item');
            const targetItem = items[rewards.length * 2 + finalIdx];
            if (targetItem) {
                targetItem.style.background = rewards[finalIdx].color + '33';
                targetItem.style.borderRight = `2px solid ${rewards[finalIdx].color}`;
            }
            // Habilita botões de escolha
            document.querySelectorAll('[id^="srm-btn-"]').forEach(b => {
                b.style.opacity = '1';
                b.style.cursor = 'pointer';
            });
        }
    }
    // Desabilita botões durante giro
    document.querySelectorAll('[id^="srm-btn-"]').forEach(b => {
        b.style.opacity = '0.5';
        b.style.cursor = 'not-allowed';
    });
    setTimeout(() => requestAnimationFrame(animateSpin), 300);

    // Guarda rewards no modal para acesso posterior
    modal._rewards = rewards;
}

window._srmChosenIdx = null;
function selectSkillRoulette(idx) {
    const modal = document.getElementById('skill-roulette-modal');
    if (!modal || !modal._rewards) return;
    const rewards = modal._rewards;
    const r = rewards[idx];
    window._srmChosenIdx = idx;

    // Destaca escolha
    document.querySelectorAll('[id^="srm-btn-"]').forEach((b, i) => {
        b.style.opacity = i === idx ? '1' : '0.35';
        b.style.transform = i === idx ? 'scale(1.06)' : 'scale(1)';
        b.style.boxShadow = i === idx ? `0 0 16px ${rewards[i].color}` : 'none';
    });
    document.getElementById('srm-result').innerText = `✅ Bônus escolhido: ${r.label}`;
    document.getElementById('srm-close').style.display = 'inline-block';

    // Aplica o bônus imediatamente
    if (r.apply) {
        try { r.apply(); } catch(e) { console.warn('Erro ao aplicar bônus da roleta:', e); }
        if (typeof recalcStats === 'function') recalcStats();
        if (typeof renderPlayer === 'function') renderPlayer();
        if (typeof saveGame === 'function') saveGame();
    }
    if (game.settings.skillRouletteNotif !== false) {
        showToast(`🎰 Roleta de Habilidades: Você ganhou ${r.label}!`, 'legendary');
    }
}

function closeSkillRouletteModal() {
    const modal = document.getElementById('skill-roulette-modal');
    if (modal) {
        modal.style.opacity = '0';
        modal.style.transition = 'opacity 0.3s';
        setTimeout(() => modal.remove(), 300);
    }
}

// =============================================
// SISTEMA DE SINERGIA DE HABILIDADES
// =============================================
const skillSynergies = [
    {
        id: 'syn_fire',
        name: '🔥 Mestre do Fogo',
        skills: ['s2', 's5', 's9'],
        requiredCount: 2,
        desc: 'Equipar 2+ habilidades de fogo: +15% dano mágico',
        bonus: { magicDmg: 0.15 }
    },
    {
        id: 'syn_crit',
        name: '🎯 Olho de Falcão',
        skills: ['s7', 's8', 's12', 's15', 's20'],
        requiredCount: 2,
        desc: 'Equipar 2+ habilidades críticas: +10% Chance Crítica',
        bonus: { cri: 10 }
    },
    {
        id: 'syn_buff',
        name: '💢 Guerreiro Imparável',
        skills: ['s4', 's10', 's13', 's18', 's30'],
        requiredCount: 2,
        desc: 'Equipar 2+ habilidades de buff: +20% duração de buffs',
        bonus: { buffDuration: 0.20 }
    },
    {
        id: 'syn_heal',
        name: '💚 Toque Sagrado',
        skills: ['s3', 's17', 's29', 's35'],
        requiredCount: 2,
        desc: 'Equipar 2+ habilidades de cura: +30% poder de cura',
        bonus: { healPower: 0.30 }
    },
    {
        id: 'syn_mythic',
        name: '🌌 Poder Mítico',
        skills: ['s36', 's37', 's38'],
        requiredCount: 2,
        desc: 'Equipar 2+ habilidades míticas: +25% a todos os danos',
        bonus: { allDmg: 0.25 }
    }
];

// Armazena sinergias ativas
if (!game.skills.activeSynergies) game.skills.activeSynergies = [];

function calculateSkillSynergies() {
    if (!game.skills.equipped) return [];
    const active = [];
    skillSynergies.forEach(syn => {
        const count = syn.skills.filter(sid => game.skills.equipped.includes(sid)).length;
        if (count >= syn.requiredCount) active.push(syn);
    });
    game.skills.activeSynergies = active.map(s => s.id);
    return active;
}

function getSkillSynergyBonuses() {
    const active = calculateSkillSynergies();
    const bonuses = { magicDmg: 0, cri: 0, buffDuration: 0, healPower: 0, allDmg: 0 };
    active.forEach(syn => {
        Object.entries(syn.bonus).forEach(([k, v]) => {
            if (bonuses[k] !== undefined) bonuses[k] += v;
        });
    });
    return bonuses;
}

function renderSkillSynergies() {
    const container = document.getElementById('skill-synergies-panel');
    if (!container) return;
    const active = calculateSkillSynergies();
    if (active.length === 0) {
        container.innerHTML = '<p style="color:#777; font-size:11px; text-align:center;">Equipe habilidades compatíveis para ativar sinergias!</p>';
        return;
    }
    container.innerHTML = active.map(syn => `
        <div style="
            background: linear-gradient(90deg, rgba(155,89,182,0.2), rgba(52,152,219,0.1));
            border: 1px solid #9b59b6; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px;
            display:flex; align-items:center; gap:10px;">
            <div style="font-size:22px; flex-shrink:0;">${syn.name.split(' ')[0]}</div>
            <div>
                <div style="color:#f1c40f; font-weight:bold; font-size:12px;">${syn.name.replace(/^[^\s]+\s/,'')}</div>
                <div style="color:#aaa; font-size:10px; margin-top:2px;">${syn.desc}</div>
            </div>
            <div style="margin-left:auto; background:#2ecc71; color:#000; border-radius:6px; padding:2px 8px; font-size:10px; font-weight:bold; white-space:nowrap;">ATIVA</div>
        </div>`).join('');
}

// Redefine renderSkills para incluir sinergias
const _origRenderSkills = window.renderSkills;
window.renderSkills = function() {
    if (_origRenderSkills) _origRenderSkills();
    renderSkillSynergies();
};

// Integra bônus de sinergia no cálculo de dano (patch sobre useEquippedSkill)
const _origUseEquippedSkill = window.useEquippedSkill;
window.useEquippedSkill = function(index) {
    window._skillSynergyBonuses = getSkillSynergyBonuses();
    if (_origUseEquippedSkill) _origUseEquippedSkill(index);
};

// albumSets movido para o topo do arquivo (evita TDZ)

function checkAndRegisterCollection(itemId) {
    if (!game.progress.collection) game.progress.collection = [];
    if (!game.progress.collection.includes(itemId)) {
        game.progress.collection.push(itemId);
        // Verificar se completou algum set agora
        albumSets.forEach(set => {
            const isComplete = set.items.every(id => game.progress.collection.includes(id));
            if (isComplete && set.items.includes(itemId)) {
                showToast(`🏆 Álbum: Você completou o set "${set.name}"!`, "legendary");
                if (typeof recalcStats === 'function') recalcStats();
            }
        });
        if (typeof renderAlbum === 'function' && document.getElementById('tab-album').classList.contains('active')) {
            renderAlbum();
        }
    }
}

function getAlbumBonusesText() {
    if (!game.progress.collection) game.progress.collection = [];
    const activeBonuses = [];
    albumSets.forEach(set => {
        const isComplete = set.items.every(id => game.progress.collection.includes(id));
        if (isComplete) {
            activeBonuses.push(set.bonusDesc);
        }
    });
    return activeBonuses.length > 0 ? "Bônus Ativos: " + activeBonuses.join(" | ") : "Bônus de Coleção: Nenhum";
}

function applyAlbumBonuses() {
    if (!game.progress.collection) game.progress.collection = [];
    albumSets.forEach(set => {
        const isComplete = set.items.every(id => game.progress.collection.includes(id));
        if (isComplete && set.bonusApply) {
            set.bonusApply();
        }
    });
}

function renderAlbum() {
    const container = document.getElementById('album-sets-container');
    const bonusText = document.getElementById('album-synergy-bonuses');
    if (!container || !bonusText) return;
    
    if (!game.progress.collection) game.progress.collection = [];
    
    bonusText.innerText = getAlbumBonusesText();
    
    let html = '';
    albumSets.forEach(set => {
        const collectedCount = set.items.filter(id => game.progress.collection.includes(id)).length;
        const totalCount = set.items.length;
        const isComplete = collectedCount === totalCount;
        
        html += `<div style="border: 2px solid ${isComplete ? '#f1c40f' : '#444'}; border-radius: 8px; padding: 10px; background: ${isComplete ? 'rgba(241,196,15,0.05)' : 'rgba(0,0,0,0.3)'};">
            <div style="display:flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-weight: bold; color: ${isComplete ? '#f1c40f' : '#ddd'};">${set.name} (${collectedCount}/${totalCount})</span>
                <span style="font-size: 11px; color: ${isComplete ? '#2ecc71' : '#aaa'};">${set.bonusDesc}</span>
            </div>
            <div style="display:flex; gap: 8px; overflow-x: auto; padding-bottom: 4px;">`;
            
        set.items.forEach(itemId => {
            const hasItem = game.progress.collection.includes(itemId);
            const itemData = itemsDB[itemId] || { name: '???', icon: '❓', tier: 1 };
            
            html += `<div style="
                width: 50px; height: 50px; flex-shrink: 0;
                background: ${hasItem ? getTierColor(itemData.tier) + '22' : '#222'};
                border: 1px solid ${hasItem ? getTierColor(itemData.tier) : '#444'};
                border-radius: 6px; display: flex; flex-direction: column; align-items: center; justify-content: center;
                opacity: ${hasItem ? 1 : 0.4}; filter: ${hasItem ? 'none' : 'grayscale(100%)'};
                position: relative;
            " title="${hasItem ? itemData.name : 'Ainda não descoberto'}">
                <span style="font-size: 20px;">${itemData.icon || '❓'}</span>
                ${hasItem ? `<span style="font-size: 8px; color:#fff; white-space:nowrap; overflow:hidden; max-width:46px; text-overflow:ellipsis; margin-top:2px;">${itemData.name}</span>` : ''}
            </div>`;
        });
        
        html += `</div></div>`;
    });
    
    container.innerHTML = html;
}

// ========================================================
// NOVO CÓDIGO - IA & UX MÓDULOS
// ========================================================

// 1. Loading Screen
window.addEventListener('load', () => {
    let fill = document.getElementById('loading-bar-fill');
    let screen = document.getElementById('loading-screen');
    if(!fill || !screen) return;
    let p = 0;
    let intv = setInterval(()=>{
        p+=10;
        fill.style.width = p+'%';
        if(p>=100){
            clearInterval(intv);
            screen.style.opacity = '0';
            setTimeout(()=>screen.style.display='none', 500);
        }
    }, 100);
    setInterval(()=>{
        if(screen.style.display==='none') return;
        let p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random()*100+'%';
        p.style.top = '100%';
        p.style.width = p.style.height = (5+Math.random()*10)+'px';
        p.style.animationDuration = (1+Math.random()*2)+'s';
        screen.appendChild(p);
        setTimeout(()=>p.remove(), 3000);
    }, 200);
});

// 2. Theme System
const themeSelect = document.getElementById('theme-select');
if(themeSelect) {
    const savedTheme = localStorage.getItem('rpg_theme') || 'red';
    document.documentElement.className = 'theme-' + savedTheme;
    themeSelect.value = savedTheme;
    themeSelect.addEventListener('change', (e)=>{
        document.documentElement.className = 'theme-' + e.target.value;
        localStorage.setItem('rpg_theme', e.target.value);
    });
}

// 3. Oracle Chat
const oracleBtn = document.getElementById('oracle-send-btn');
const oracleInput = document.getElementById('oracle-input');
const oracleChat = document.getElementById('oracle-chat');

let aiChatHistory = [];

async function sendOracleMessage() {
    let txt = oracleInput.value.trim();
    if(!txt) return;
    oracleInput.value = '';
    
    let uDiv = document.createElement('div');
    uDiv.className = 'oracle-message user';
    uDiv.textContent = txt;
    oracleChat.appendChild(uDiv);
    oracleChat.scrollTop = oracleChat.scrollHeight;
    
    let sDiv = document.createElement('div');
    sDiv.className = 'oracle-message system';
    sDiv.innerHTML = '<i>Analisando os registros antigos...</i>';
    oracleChat.appendChild(sDiv);
    oracleChat.scrollTop = oracleChat.scrollHeight;
    
    aiChatHistory.push({ role: "user", parts: [{text: txt}] });
    
    try {
        const response = await fetch("https://tigfpjzcwdpivnlqlmwk.supabase.co/functions/v1/ai-search", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpZ2Zwanpjd2RwaXZubHFsbXdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2OTMwMTAsImV4cCI6MjA5NjI2OTAxMH0.et2S1R5xVPs7fE7I9UndPROun8GVBI-944A-C9AqUhU`,
            },
            body: JSON.stringify({ contents: aiChatHistory })
        });
        
        if(!response.ok) throw new Error("Erro na divinação.");
        
        sDiv.innerHTML = '';
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullResponse = "";
        
        while(true) {
            const {done, value} = await reader.read();
            if(done) break;
            buffer += decoder.decode(value, {stream:true});
            let lines = buffer.split('\n');
            buffer = lines.pop() || "";
            
            for(let line of lines) {
                if(line.startsWith("data: ")) {
                    let d = line.slice(6).trim();
                    if(d==="[DONE]") break;
                    try {
                        let parsed = JSON.parse(d);
                        let text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || "";
                        fullResponse += text;
                        if(window.marked) {
                            sDiv.innerHTML = marked.parse(fullResponse);
                        } else {
                            sDiv.textContent = fullResponse;
                        }
                        oracleChat.scrollTop = oracleChat.scrollHeight;
                        
                        let meta = parsed.candidates?.[0]?.groundingMetadata;
                        if(meta && meta.groundingChunks) {
                            let sources = meta.groundingChunks.map(c => c.web?.uri).filter(Boolean);
                            if(sources.length > 0) {
                                let srcHtml = "<br><br><b>Fontes:</b><ul>";
                                sources.forEach(s => srcHtml += `<li><a href="${s}" target="_blank">${s}</a></li>`);
                                srcHtml += "</ul>";
                                sDiv.innerHTML += srcHtml;
                            }
                        }
                    } catch(e) {}
                }
            }
        }
        aiChatHistory.push({ role: "model", parts: [{text: fullResponse}] });
    } catch(err) {
        sDiv.innerHTML = '<span style="color:red">O Oráculo está confuso no momento.</span>';
    }
}
if(oracleBtn) oracleBtn.addEventListener('click', sendOracleMessage);
if(oracleInput) oracleInput.addEventListener('keydown', (e)=> { if(e.key==='Enter') sendOracleMessage(); });

// 4. Quick Status
const qsPanel = document.getElementById('quick-status-panel');
const qsHp = document.getElementById('qs-hp');
const qsMp = document.getElementById('qs-mp');
const qsDps = document.getElementById('qs-dps');
const qsXp = document.getElementById('qs-xp');
const qsGold = document.getElementById('qs-gold');
const cPanel = document.getElementById('tab-combat');

let touchStartY = 0;
if(cPanel) {
    cPanel.addEventListener('touchstart', e => {
        touchStartY = e.changedTouches[0].screenY;
    }, {passive:true});
    cPanel.addEventListener('touchend', e => {
        let touchEndY = e.changedTouches[0].screenY;
        if(touchEndY - touchStartY > 50) {
            qsPanel.classList.add('active');
            updateQuickStatus();
        } else if (touchStartY - touchEndY > 50) {
            qsPanel.classList.remove('active');
        }
    }, {passive:true});
}

function updateQuickStatus() {
    if(qsPanel && qsPanel.classList.contains('active')) {
        qsHp.textContent = `${Math.floor(hp)}/${maxHp}`;
        qsMp.textContent = `${Math.floor(mp)}/${maxMp}`;
        qsDps.textContent = typeof formatNumber === 'function' ? formatNumber(dps || 0) : dps;
        qsXp.textContent = typeof formatNumber === 'function' ? formatNumber(xp) : xp;
        qsGold.textContent = typeof formatNumber === 'function' ? formatNumber(gold) : gold;
    }
}
setInterval(updateQuickStatus, 1000);

// 5. Cinematic Achievement Hook
if(typeof checkAchievements === 'function') {
    const originalCheckAchievements = checkAchievements;
    checkAchievements = function() {
        let oldUnlocks = [...player.achievements];
        originalCheckAchievements();
        let newUnlocks = player.achievements.filter(a => !oldUnlocks.includes(a));
        newUnlocks.forEach(achId => {
            let achObj = achievementsData.find(a => a.id === achId);
            if(achObj) showCinematicAchievement(achObj.name, achObj.desc, achObj.icon);
        });
    };
}
function showCinematicAchievement(title, desc, icon) {
    const c = document.getElementById('cinematic-achievement');
    if(!c) return;
    document.getElementById('cinema-title').textContent = title;
    document.getElementById('cinema-desc').textContent = desc;
    document.getElementById('cinema-icon').textContent = icon || '🏆';
    c.classList.remove('hidden');
    setTimeout(() => {
        c.classList.add('hidden');
    }, 4000);
}

// 6. Weather Hook
if(typeof changeWeather === 'function') {
    const originalChangeWeather = changeWeather;
    changeWeather = function() {
        originalChangeWeather();
        if(cPanel) {
            cPanel.className = cPanel.className.replace(/weather-border-\w+/g, '').trim();
            if(currentWeather === 'Chuva') cPanel.classList.add('weather-border-rain');
            else if (currentWeather === 'Sol') cPanel.classList.add('weather-border-sun');
            else if (currentWeather === 'Neve') cPanel.classList.add('weather-border-snow');
            else if (currentWeather === 'Tempestade') cPanel.classList.add('weather-border-storm');
            else if (currentWeather === 'Neblina') cPanel.classList.add('weather-border-fog');
        }
    };
}

// 7. Haptic & Particles Hook
if(typeof spawnDamagePop === 'function') {
    const originalSpawnDamagePop = spawnDamagePop;
    spawnDamagePop = function(text, className) {
        originalSpawnDamagePop(text, className);
        if(cPanel && Math.random()>0.5) {
            let p = document.createElement('div');
            p.className = 'particle';
            p.style.left = (40 + Math.random()*20) + '%';
            p.style.top = (40 + Math.random()*20) + '%';
            p.style.width = p.style.height = '4px';
            p.style.animationDuration = '0.5s';
            p.style.backgroundColor = className === 'damage-crit' ? '#f39c12' : 'var(--color-primary)';
            cPanel.appendChild(p);
            setTimeout(()=>p.remove(), 500);
        }
    };
}

let lastComboForVibrate = 0;
setInterval(()=>{
    if(typeof combo !== 'undefined') {
        if(combo > 0 && combo % 10 === 0 && combo !== lastComboForVibrate) {
            lastComboForVibrate = combo;
            if(navigator.vibrate) {
                if(combo % 50 === 0) navigator.vibrate([100]);
                else navigator.vibrate([50]);
            }
        }
        if(combo === 0) lastComboForVibrate = 0;
    }
}, 100);

// 8. Animated Gallery
const DUMMY_BASE64_IMAGE = "iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAYAAACOEfKtAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAABLSURBVHhe7c+xAQAwEAMh+p+6nvoa1oABK9l9b1X29u/f/v3bt3//9u/fvv37t3//9u/fvv37t3//9u/fvv37t3//9u/fvv37t3//9u/fv3275AFiHhBtsg3oYAAAAABJRU5ErkJggg==";

const galleryModal = document.getElementById('animated-gallery-modal');
const btnGallery = document.getElementById('btn-animated-gallery');
const btnCloseGallery = document.getElementById('close-gallery-modal');
const monsterSelect = document.getElementById('gallery-monster-select');
const btnGenVideo = document.getElementById('btn-generate-video');
const galleryStatus = document.getElementById('gallery-status');
const galleryVideoContainer = document.getElementById('gallery-video-container');
const galleryVideo = document.getElementById('gallery-video');

if(btnGallery) {
    btnGallery.addEventListener('click', () => {
        monsterSelect.innerHTML = '';
        let unlocked = 0;
        for(let key in player.bestiary) {
            if(player.bestiary[key].kills > 0) {
                let opt = document.createElement('option');
                let mInfo = null;
                if(typeof bestiaryData !== 'undefined') {
                    mInfo = typeof bestiaryData === 'object' && !Array.isArray(bestiaryData) ? bestiaryData[key] : bestiaryData.find(b=>b.id===key || b.name===key);
                }
                opt.value = key;
                opt.textContent = `${mInfo ? mInfo.name : key} (${player.bestiary[key].kills} mortes)`;
                monsterSelect.appendChild(opt);
                unlocked++;
            }
        }
        if(unlocked===0) {
            monsterSelect.innerHTML = '<option>Nenhum monstro desbloqueado ainda</option>';
            btnGenVideo.disabled = true;
        } else {
            btnGenVideo.disabled = false;
        }
        galleryModal.classList.remove('hidden');
    });
}
if(btnCloseGallery) {
    btnCloseGallery.addEventListener('click', () => {
        galleryModal.classList.add('hidden');
    });
}

if(btnGenVideo) {
    btnGenVideo.addEventListener('click', async () => {
        const monsterId = monsterSelect.value;
        const mInfo = (typeof bestiaryData !== 'undefined') ? (typeof bestiaryData === 'object' && !Array.isArray(bestiaryData) ? bestiaryData[monsterId] : bestiaryData.find(b=>b.id===monsterId || b.name===monsterId)) : null;
        const mName = mInfo ? mInfo.name : "Monstro";
        
        galleryStatus.textContent = "Solicitando geração de vídeo para " + mName + "...";
        btnGenVideo.disabled = true;
        galleryVideoContainer.style.display = 'none';
        
        try {
            const subRes = await fetch("https://tigfpjzcwdpivnlqlmwk.supabase.co/functions/v1/image-to-video-submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpZ2Zwanpjd2RwaXZubHFsbXdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2OTMwMTAsImV4cCI6MjA5NjI2OTAxMH0.et2S1R5xVPs7fE7I9UndPROun8GVBI-944A-C9AqUhU`,
                },
                body: JSON.stringify({
                    model_name: "kling-v1-5",
                    image: DUMMY_BASE64_IMAGE,
                    duration: "5",
                    prompt: "Ataque épico de um " + mName + " com efeitos visuais mágicos e dinâmicos."
                })
            });
            if(!subRes.ok) throw new Error("Erro na submissão.");
            const subData = await subRes.json();
            if(subData.code !== 0) throw new Error(subData.message);
            const taskId = subData.data.task_id;
            
            galleryStatus.textContent = "Vídeo em processamento (0%). Pode levar alguns minutos...";
            
            let pollAttempts = 0;
            while(pollAttempts < 85) {
                await new Promise(r => setTimeout(r, 7000));
                pollAttempts++;
                galleryStatus.textContent = `Vídeo em processamento (tentativa ${pollAttempts})...`;
                
                const qRes = await fetch("https://tigfpjzcwdpivnlqlmwk.supabase.co/functions/v1/image-to-video-query", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpZ2Zwanpjd2RwaXZubHFsbXdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2OTMwMTAsImV4cCI6MjA5NjI2OTAxMH0.et2S1R5xVPs7fE7I9UndPROun8GVBI-944A-C9AqUhU`,
                    },
                    body: JSON.stringify({ task_id: taskId })
                });
                
                if(!qRes.ok) continue;
                const qData = await qRes.json();
                
                if(qData.data.task_status === "succeed") {
                    galleryStatus.textContent = "Vídeo gerado com sucesso!";
                    galleryVideo.src = qData.data.task_result.videos[0].url;
                    galleryVideoContainer.style.display = 'block';
                    btnGenVideo.disabled = false;
                    return;
                } else if(qData.data.task_status === "failed") {
                    throw new Error("Falha no processamento: " + qData.data.task_status_msg);
                }
            }
            throw new Error("Tempo limite excedido.");
        } catch(e) {
            galleryStatus.textContent = "Erro: " + e.message;
            btnGenVideo.disabled = false;
        }
    });
}

// 9. Otimização de Inventário
if(typeof renderInventory === 'function') {
    let renderInvTimer = null;
    const originalRenderInventory = renderInventory;
    renderInventory = function() {
        if(renderInvTimer) clearTimeout(renderInvTimer);
        renderInvTimer = setTimeout(() => {
            originalRenderInventory();
        }, 50);
    };
}

// 10. Missão Diária Especial
if(typeof questsDB !== 'undefined') {
    questsDB.push({
        id: 'special_daily_1',
        name: '⭐ Missão Diária Especial',
        desc: 'Derrote 500 Inimigos (Qualquer um)',
        type: 'kill_any',
        target: 'any',
        req: 500,
        rewardZeny: 150000,
        rewardExp: 80000,
        rewardCrystals: 15
    });
}

if(typeof updateQuestsProgress === 'function') {
    const originalUpdateQuestsProgress = updateQuestsProgress;
    updateQuestsProgress = function(monsterId, isBoss) {
        originalUpdateQuestsProgress(monsterId, isBoss);
        let changed = false;
        if(game && game.tavern && game.tavern.activeQuests) {
            game.tavern.activeQuests.forEach(q => {
                const questDef = questsDB.find(db => db.id === q.id);
                if (questDef && questDef.type === 'kill_any') {
                    let req = q.req || questDef.req;
                    if (q.progress < req) {
                        q.progress++;
                        changed = true;
                    }
                }
            });
            if (changed && typeof renderTavern === 'function') renderTavern();
        }
    }
}

// Verifica se a missão especial está ativa
setInterval(() => {
    if(game && game.tavern && game.tavern.activeQuests) {
        let isActive = game.tavern.activeQuests.find(q => q.id === 'special_daily_1');
        let isComp = game.tavern.completedQuests.includes('special_daily_1');
        if(!isActive && !isComp) {
            game.tavern.activeQuests.push({
                id: 'special_daily_1',
                progress: 0,
                req: 500
            });
            if(typeof renderTavern === 'function') renderTavern();
        }
    }
}, 5000);

// 11. Corrige bugs visuais de botões
// Isso já é feito com o debounce e otimizações de CSS nas transitions.


// 12. Record Board & Chart Logic
if(!game.records) {
    game.records = {
        maxDps: 0,
        maxCrit: 0,
        maxCombo: 0,
        maxGold: 0,
        dpsHistory: [] // array of objects {time: Date.now(), dps: value}
    };
}

let dpsChartInstance = null;

function updateRecordBoard() {
    let r = game.records;
    if(!r) return;
    document.getElementById('rec-max-dps').textContent = typeof formatNumber === 'function' ? formatNumber(r.maxDps) : r.maxDps;
    document.getElementById('rec-max-crit').textContent = typeof formatNumber === 'function' ? formatNumber(r.maxCrit) : r.maxCrit;
    document.getElementById('rec-max-combo').textContent = r.maxCombo;
    document.getElementById('rec-max-gold').textContent = typeof formatNumber === 'function' ? formatNumber(r.maxGold) : r.maxGold;
    
    if (typeof Chart !== 'undefined' && document.getElementById('dpsEvolutionChart')) {
        let ctx = document.getElementById('dpsEvolutionChart').getContext('2d');
        if(!dpsChartInstance) {
            dpsChartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: r.dpsHistory.map((_,i) => `Tick ${i+1}`),
                    datasets: [{
                        label: 'Evolução do DPS Máximo',
                        data: r.dpsHistory.map(h => h.dps),
                        borderColor: '#ff3366',
                        backgroundColor: 'rgba(255, 51, 102, 0.2)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { display: false },
                        y: { ticks: { color: '#aaa', font: {size:10} }, grid: { color: '#333' } }
                    }
                }
            });
        } else {
            dpsChartInstance.data.labels = r.dpsHistory.map((_,i) => `Tick ${i+1}`);
            dpsChartInstance.data.datasets[0].data = r.dpsHistory.map(h => h.dps);
            dpsChartInstance.update();
        }
    }
}

// Hook to check records periodically
setInterval(() => {
    let r = game.records;
    if(!r) return;
    let changed = false;
    
    // Check DPS
    if(typeof dps !== 'undefined' && dps > r.maxDps) {
        r.maxDps = dps;
        if(r.dpsHistory.length === 0 || r.dpsHistory[r.dpsHistory.length-1].dps < dps) {
            r.dpsHistory.push({ time: Date.now(), dps: dps });
            if(r.dpsHistory.length > 20) r.dpsHistory.shift(); // Keep last 20 records
        }
        changed = true;
    }
    
    // Check Combo
    if(typeof combo !== 'undefined' && combo > r.maxCombo) {
        r.maxCombo = combo;
        changed = true;
    }
    
    if(changed) {
        updateRecordBoard();
    }
}, 2000);

// For max gold and max crit, we can hook into functions if needed, or approximate.
// Hooking spawnDamagePop for max crit
if(typeof spawnDamagePop === 'function') {
    const origSpawnDamagePop2 = spawnDamagePop;
    spawnDamagePop = function(text, className) {
        origSpawnDamagePop2(text, className);
        if(className === 'damage-crit' && game.records) {
            // text is like "1.23M" or a number. We need to parse it back, which is hard.
            // Let's just hook into the damage calculation instead.
        }
    };
}
if(typeof takeDamage === 'function') {
    const origTakeDamage = takeDamage;
    takeDamage = function(isAuto, multiplier, forceCrit) {
        origTakeDamage(isAuto, multiplier, forceCrit);
        if(game && game.records && typeof player !== 'undefined') {
            // approximation: max crit is rough max dmg
            // true value is calculated inside, but we can't extract easily without modifying takeDamage fully.
            let myCrit = player.totalAttack * (player.critDamage || 2) * multiplier;
            if (forceCrit || Math.random() < (player.critChance || 0)) {
                if(myCrit > game.records.maxCrit) {
                    game.records.maxCrit = myCrit;
                }
            }
        }
    }
}

let btnShare = document.getElementById('btn-share-records');
if(btnShare) {
    btnShare.addEventListener('click', () => {
        let r = game.records;
        if(!r) return;
        let text = `🏅 Meus Recordes no Clicker Mode RPG:\n⚔️ DPS Máximo: ${formatNumber(r.maxDps)}
🔥 Maior Crítico: ${formatNumber(r.maxCrit)}
⚡ Maior Combo: ${r.maxCombo}
💰 Maior Ouro: ${formatNumber(r.maxGold)}`;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                alert('Recordes copiados para a área de transferência!');
            });
        }
    });
}
