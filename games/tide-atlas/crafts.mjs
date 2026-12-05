import {checkText} from './wording.mjs';
export const disciplines={poem:'诗作',music:'乐曲',art:'画作'};
export const rewards={claim:8,stamp:2,light:4,note:3,land:10,creation:6,fence:5};
export const palette=['#f9f2dd','#263c51','#368a85','#80b995','#ebc36c','#cf7953','#9f586c','#759dc1','#535478'];
export const noteNames=['低音哆','来','咪','发','嗦','拉','西','高音哆'];
export const voices={bell:'玻璃琴',flute:'海笛',reed:'簧风琴'};
export const beats=12, artSize=12;
export function workData(kind,data){
  if(kind==='poem'){
    const value=checkText('note',data?.text);
    if(value.error)throw Error(value.error.replace('留言','诗文'));
    return {text:value.text};
  }
  if(kind==='music'){
    const {steps,tempo,voice}=data || {};
    if(!Array.isArray(steps) || steps.length!==beats || !steps.every(n=>Number.isInteger(n)&&n>=-1&&n<noteNames.length) ||
       !steps.some(n=>n>=0) || ![72,96,120].includes(tempo) || typeof voice!=='string' || !Object.hasOwn(voices,voice))throw Error('请在乐谱上写下音符，再选好速度和音色。');
    return {steps,tempo,voice};
  }
  if(kind==='art'){
    const pixels=data?.pixels;
    if(typeof pixels!=='string' || !/^[0-8]{144}$/.test(pixels) || !/[1-8]/.test(pixels))throw Error('请先在画布上添一笔颜色。');
    return {pixels};
  }
  throw Error('未知作品类型。');
}

export const blueprints={
  cottage:{name:'海岸小屋',cost:6},atelier:{name:'天光画室',cost:12},
  hall:{name:'海湾音乐厅',cost:18},lookout:{name:'观潮塔',cost:24}
};
export const roofs={terra:['赤陶','#b85436'],slate:['靛青','#375d76'],sage:['鼠尾草','#648864']};

export function workRoyalty(price, sellerIsAuthor) {
  return sellerIsAuthor ? 0 : Math.floor(price / 10);
}
