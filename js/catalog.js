export const rooms = {
  school:['학교','칠판, 지구본, 종을 톡 눌러 보세요.',[]],
  living:['거실','러그 위 친구를 쓰다듬거나 장난감을 건네 보세요.',[
    ['bear','곰인형','hug',.29,.77],['ball','공','ball',.74,.81],['book','그림책','book',.84,.68],
    ['','소파','sit',.39,.43],['','조명','light',.77,.36],['','춤추기','dance',.88,.42]]],
  kitchen:['주방','음식이나 물을 모모의 입 가까이 가져가세요.',[
    ['berry','딸기','eat',.24,.76],['water','물','sip',.34,.65],['pancake','팬케이크','eat',.72,.76],['sandwich','샌드위치','eat',.83,.67],['cake','케이크','eat',.82,.84],
    ['','조리대','cook',.68,.40],['','설거지','dishes',.47,.39]]],
  bath:['욕실','비누로 문지른 곳에 거품이 생겨요. 샤워기로 씻어 주세요.',[
    ['','욕조','tub',.49,.43],['','물 받기','tap',.64,.40],['soap','비누','soap',.20,.75],['shower','샤워기','shower',.30,.83],['towel','수건','dry',.70,.80],['brush','칫솔','brush',.83,.83],['dryer','드라이어','dry',.85,.65],['','변기','toilet',.16,.45],['','내리기','flush',.17,.54],['','손 씻기','hands',.80,.44]]],
  bedroom:['침실','베개와 이불을 옮기고 모모를 재워 주세요.',[
    ['quilt','이불','sleep',.72,.80],['pillow','베개','pillow',.25,.68],['bear','인형','hug',.25,.82],['','침대','bed',.47,.45],['','무드등','light',.18,.40],['','자장가','music',.82,.51],['','잠옷','pajama',.82,.65]]],
  wardrobe:['드레스룸','옷장을 열거나 장식을 모모에게 끌어다 놓으세요.',[
    ['bow','리본','bow',.22,.78],['wand','지팡이','wand',.78,.79],['flower','꽃','flower',.83,.66],['','옷장','wardrobe',.22,.44],['','화장대','makeup',.82,.43]]],
  garden:['정원','씨앗을 심고 물을 주세요.',[
    ['seed','씨앗','plant',.18,.78],['can','물뿌리개','water',.28,.84],['flower','꽃 모으기','harvest',.78,.74],['','그네','swing',.84,.40],['','연못','fish',.22,.45],['ball','공','ball',.83,.63],['','산책','walk',.16,.57],['','비눗방울','bubbles',.83,.53]]]
};
export const propKeys='bear ball book bow wand berry water pancake sandwich cake soap shower towel brush dryer quilt pillow can seed flower'.split(' ');
export const clothes=['none','dress','party','shirt','blouse','knit','skirt','pants','jacket','coat','pajama','animal','season','shoes'];
export const clothingNames=['기본','공주 드레스','파티 원피스','티셔츠','블라우스','니트','치마','바지','재킷','코트','잠옷','동물 의상','계절 의상','신발'];
export const inventory=[['별빛 리본',80,1,'bow'],['마법 지팡이',120,2,'wand'],['분홍 꽃핀',45,1,'flower'],['곰인형',70,1,'bear'],['포근한 베개',55,1,'pillow'],['민트 소파',90,1,'sofa'],['동화책 책장',110,1,'bookcase']];

export const decorations=[["bow","리본"],["crown","왕관"],["clip","머리핀"],["flower","꽃"],["hat","모자"],["necklace","목걸이"],["bag","가방"],["wand","마법 지팡이"],["glasses","안경"],["badge","별 배지"]];

export const furnitureSizes={bear:[.13,.13],pillow:[.13,.13],sofa:[.34,.21],bookcase:[.23,.35]};
