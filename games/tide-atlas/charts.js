export const DAILY_INK = 3;
export const BEACON_GOAL = 3;
export const terrainNames = { meadow: '草甸', grove: '松林', rock: '山脊', dune: '沙岸', tower: '古灯塔' };
const shores = [
  '.............',
  '...###....##.',
  '..#####..####',
  '.######..###.',
  '..###..#..#..',
  '......####...',
  '..##.######..',
  '.###..####...',
  '..#....##....'
];
const beacons = new Map([['E03', '雾角灯塔'], ['K03', '白帆灯塔'], ['H07', '月湾灯塔']]);
const chartNames = ['海龟群岛', '听鲸群岛', '夜帆群岛', '候星群岛', '浮光群岛', '远岬群岛'];
export const chartName = volume => chartNames[(volume - 1) % chartNames.length];
export function noise(seed) {
  let n = Math.imul(seed ^ 0x51f2a3, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function chart(volume) {
  const out = [];
  for (const [row, mask] of shores.entries()) {
    for (const [col, cell] of [...mask].entries()) {
      if (cell === '.') continue;
      const id = String.fromCharCode(65 + col) + String(row + 1).padStart(2, '0');
      const seed = volume * 1000 + row * 17 + col;
      const terrain = beacons.has(id) ? 'tower' : ['meadow','grove','grove','rock','meadow','dune'][Math.floor(noise(seed) * 6)];
      out.push({id, row, col, seed, terrain, beacon: beacons.get(id) || null});
    }
  }
  return out;
}

// Temporary land is a separate layer. Permanent coordinates and ownership never change with the tide.
export function visibleChart(state){
  const islands=(state.tides?.events || []).map(event=>({
    id:event.tile,col:event.tile.charCodeAt(0)-65,row:Number(event.tile.slice(1))-1,
    seed:100+event.tile.charCodeAt(0),terrain:event.symbol,event
  }));
  return [...chart(state.volume),...islands];
}
