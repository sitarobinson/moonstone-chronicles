// Save option IDs only. Material values and labels come from this build.
/** @type {[string, number][]} */
const fur=[
 ['Cream',0xfff6ed],['Biscuit',0xe1bf91],['Apricot',0xefa45f],['Ginger',0xfa9b57],
 ['Chestnut',0xa85c3c],['Cocoa',0x73483f],['Silver',0xa8afbf],['Charcoal',0x494654]
]
export const patterns=['One tone','Two tones']
export const coatFields=/** @type {const} */ ([
 {pattern:'dogPattern',base:'dogCoat',marks:'dogMarks'},
 {pattern:'catPattern',base:'catCoat',marks:'catMarks'}
])
// Older saves have no coat choices. Keep the apricot dog and ginger cat.
const coatDefaults={dogPattern:0,dogCoat:2,dogMarks:0,catPattern:1,catCoat:0,catMarks:3}
/** @type {Record<'hair'|'eyes'|'skin'|'color'|'collar'|'gear'|'dogCoat'|'dogMarks'|'catCoat'|'catMarks', [string, number?][]>} */
export const palettes={
 gear:[],
 dogCoat:fur,dogMarks:fur,catCoat:fur,catMarks:fur,
 hair:[['Mulberry',0x802567],['Raven',0x242136],['Chestnut',0x713729],['Copper',0xb74728],['Honey',0xe9ad55],['Rose',0xe77594],['Silver',0xb0bcda]],
 eyes:[['Ocean',0x658ec1],['Jade',0x399679],['Hazel',0x99603c],['Amber',0xe28a26],['Violet',0x9668de],['Slate',0x7c879e],['Peridot',0xc6cf39]],
 skin:[['Peach',0xffe8d3],['Ivory',0xfff1e8],['Sand',0xf2bf92],['Caramel',0xc78559],['Umber',0x925136],['Espresso',0x603629]],
 color:[['Amethyst',0x653899],['Berry',0xbc305b],['Poppy',0xc44229],['Marigold',0xd98a2a],['Jade',0x08797b],['Sapphire',0x264caa],['Midnight',0x302846]],
 collar:[['Plum',0x653899],['Rose',0xce3657],['Tangerine',0xd75e29],['Mint',0x198e77],['Bluebell',0x3454be],['Midnight',0x302846]]
}
palettes.gear=[['Match outfit'],...palettes.color,['Chestnut',0x81452c]]
export const gloves=['Silk','Leather','Armor']
export const hairstyles=[['Half pony','Lob','Twin buns'],['Side sweep','Tousled','Shaggy']]
export const costumes=[
 ['Sunvale','Wildflower','Pathfinder','Moonlit','Royal guard'],
 ['Voyager','Skysailor','Forester','Stargazer','Captain']
]
export const genders=['Heroine','Hero'],companions=['Dog','Cat']
const choices={gender:genders,glove:gloves,pet:companions,dogPattern:patterns,catPattern:patterns,...palettes}
const key='moonstone.character'
function validate(data){
 const design={}
 for(const [field,options] of Object.entries(choices)){
  const id=data?.[field]
  design[field]=Number.isInteger(id)&&id>=0&&id<options.length?id:coatDefaults[field]??0
 }
 for(const [field,lists] of [['style',hairstyles],['cut',costumes]]){
  const id=data?.[field]
  design[field]=Number.isInteger(id)&&id>=0&&id<lists[design.gender].length?id:0
 }
 return design
}
export const original=Object.freeze(validate())
export function loadCharacter(store){
 try{return validate(JSON.parse((store??localStorage).getItem(key)))}
 catch{return {...original}}
}
export function saveCharacter(design,store){
 try{
  (store??localStorage).setItem(key,JSON.stringify(validate(design)))
  return true
 }catch{return false}
}
export const pigment=(design,field)=>palettes[field][design[field]][1]
