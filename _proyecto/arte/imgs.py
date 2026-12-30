from PIL import Image
O='/home/claude/render/out/';D='/home/claude/janierhub.github.io/coco/img/'
for k in ('agua','cocadas','coco_melado','coco_rallado','coco_entero'): Image.open(O+k+'.png').convert('RGB').resize((900,900),Image.LANCZOS).save(D+k+'.webp',quality=84,method=6)
Image.open(O+'hero_m.png').convert('RGB').save(D+'portada-m.webp',quality=82,method=6); h=Image.open(O+'hero.png').convert('RGB'); h.save(D+'portada.webp',quality=82,method=6); h.resize((1200,600)).save(D+'portada.jpg',quality=82)
c=Image.open(O+'coco_entero.png').convert('RGB').resize((900,900)); 
for s in (192,512): c.crop((60,40,860,840)).resize((s,s),Image.LANCZOS).save(D+f'icono-{s}.png',optimize=True)
