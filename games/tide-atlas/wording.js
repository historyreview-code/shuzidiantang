// Shared by the browser forms and the authoritative API.
const fields={workTitle:['作品名',32],name:['署名',16],place:['地标名',32],note:['留言',120]};
const segmenter=typeof Intl.Segmenter==='function' ? new Intl.Segmenter('zh',{granularity:'grapheme'}) : null;
export function charCount(text){return segmenter?Array.from(segmenter.segment(text)).length:Array.from(text).length;}
export function checkText(field,value){
  const [label,limit]=fields[field];
  const text=typeof value==='string'?value.normalize('NFC').replace(/\r\n?/g,'\n').trim():'';
  let error='';
  if(!text || !/[\p{L}\p{N}\p{P}\p{S}]/u.test(text))error='请填写'+label+'。';
  else if(charCount(text)>limit)error=label+'最多 '+limit+' 个字，目前有 '+charCount(text)+' 个。';
  else if(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/u.test(text))error=label+'含有不可见的控制字符，请删去后再试。';
  else if(field!=='note' && /[\n\t]|<\/?[a-z][^>]*>/iu.test(text))error=label+'请用一行文字填写。';
  else if(field==='note' && /(?:https?[:：]\/\/|www[.．]|[a-z\d-]+\.(?:com|cn|net|org|io)\b)/i.test(text))error='留言支持文字、标点和表情，请移除网址后再保存。';
  return {text,error};
}
