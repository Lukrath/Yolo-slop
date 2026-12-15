# Original hero lines. id: (speaker, pitch, speed, language, [(line, English)...])
# Order: arrive, skill, skill, ultimate, hurt, down. SH holds the short attack shouts per language.
L={
0:(1,1.04,1.08,'es',[('¡Ya llegué!',"I'm here!"),('¡Quítate!','Move it!'),('¡Con permiso!','Coming through!'),('¡Que arda la noche!','Let the night burn!'),('¡Ay!','Ow!'),('No puede ser...',"This can't be...")]),
1:(6,.94,1,'ar',[('أنا هنا!','I am here!'),('خذ هذه!','Take this!'),('انتبه!','Look out!'),('يا نار الجبل!','Fire of the mountain!'),('آه!','Ah!'),('أنا متعب...',"I'm tired...")]),
2:(2,1.0,1.08,'es',[('¡Órale!',"Let's go!"),('¡Ahí les va!','Here it comes!'),('¡Fuego!','Fire!'),('¡Esta sí que truena!','This one really goes bang!'),('¡Auch!','Ouch!'),('Se me apagó la mecha...','My fuse went out...')]),
3:(0,.98,1,'ar',[('هيا بنا!',"Let's go!"),('تفضل!','Help yourself!'),('ساخن جدا!','Very hot!'),('ليشتعل الفرن!','Light the oven!'),('آي!','Ow!'),('أحتاج إلى راحة...','I need a rest...')]),
4:(2,1.06,1.05,'fr',[('Me voilà !','Here I am!'),('En garde !','On guard!'),('Trop lent !','Too slow!'),('Que la mer se lève !','Let the sea rise!'),('Aïe !','Ow!'),('Je coule...',"I'm sinking...")]),
5:(9,.9,1,'fr',[('Tout le monde à bord !','All aboard!'),('Tenez bon !','Hold fast!'),('Dégagez !','Clear the way!'),('Toutes voiles dehors !','Full sail!'),('Touché !','Good hit!'),("Un homme à la mer...",'Man overboard...')]),
6:(3,1.06,1,'fr',[("J'arrive !","I'm coming!"),('Respirez !','Breathe!'),('Voilà la pluie !','Here comes the rain!'),("Que l'orage éclate !",'Let the storm break!'),('Oh là !','Oh!'),("Le ciel s'assombrit...",'The sky is going dark...')]),
7:(6,.9,.9,'fr',[('Me revoici.','Here I am again.'),('Doucement.','Gently now.'),('Et plouf !','And splash!'),("L'eau se souvient !",'The water remembers!'),('Hé !','Hey!'),('Un petit repos...','A little rest...')]),
8:(4,1.0,1,'ru',[('Я здесь.','I am here.'),('Замри!','Freeze!'),('Тебе холодно?','Are you cold?'),('Пусть придёт зима!','Let winter come!'),('Ах!','Ah!'),('Лёд треснул...','The ice has cracked...')]),
9:(5,1.0,1.12,'ru',[('Погнали!',"Let's roll!"),('С дороги!','Out of the way!'),('Не догонишь!',"You won't catch me!"),('Вьюга, за мной!','Blizzard, follow me!'),('Ай!','Ow!'),('Дальше без меня...','Go on without me...')]),
10:(3,1.26,1.1,'ru',[('Привет!','Hi!'),('Лови!','Catch!'),('Снежок!','Snowball!'),('Самый большой снежок!','The biggest snowball!'),('Ой!','Oops!'),('Так нечестно...','No fair...')]),
11:(2,.9,1,'ru',[('За работу!','To work!'),('Стоять!','Halt!'),('Я крепче льда!','I am harder than ice!'),('Лёд, расколись!','Ice, shatter!'),('Ух!','Oof!'),('Мне нужен отдых...','I need a rest...')]),
12:(7,1.0,1.12,'ja',[('いざ、参る！','Here I come!'),('一刀両断！','One clean cut!'),('遅い！','Too slow!'),('雷よ、走れ！','Lightning, run!'),('くっ！','Guh!'),('無念だ…','How bitter...')]),
13:(1,1.08,1.08,'ja',[('お待たせ！','Sorry to keep you waiting!'),('落ちろ！','Fall!'),('そこだ！','There!'),('天まで届け！','Reach the heavens!'),('痛い！','Ouch!'),('しびれちゃった…',"I'm all numb...")]),
14:(4,.95,.95,'ja',[('明かりをつけましょう。','Let us light the lamp.'),('巡りなさい。','Go around.'),('まぶしいですよ。','This will be bright.'),('嵐を、放ちます！','I release the storm!'),('うっ！','Ngh!'),('少し、休ませて…','Let me rest a little...')]),
15:(8,.98,1,'ja',[('聞こえたよ。','I heard you.'),('そこにいるね。','There you are.'),('静かに。','Quiet.'),('雷の音を聞け！','Hear the thunder!'),('うわっ！','Whoa!'),('聞き逃した…','I missed that...')]),
16:(5,1.06,.95,'it',[('Vela sori!','The garden wakes!'),('Luma, luma!','Grow, grow!'),('Ishara nuve!','Drink, little roots!'),('Asha velori tuan!','Wind, carry the forest!'),('Eya!','Oh!'),('Nuve sola...','Sleep, leaves...')]),
17:(4,1.1,1.05,'it',[('Ti sharè!','I am ready!'),('Vensha!','Thorns!'),('Sila vento!','Swift as wind!'),('Corali venshara!','Every thorn, awake!'),('Aya!','Ah!'),('Sola mirè...','The leaves fall...')]),
18:(9,.92,.95,'it',[('Tuan oru!','The old tree stands!'),('Dorum!','Fall!'),('Rasha tuan!','Roots, rise!'),('Oru, oru, velandor!','Old ones, shake the earth!'),('Orh!','Hrm!'),('Tuan sola...','The tree rests...')]),
19:(7,1.12,1.1,'it',[('Hey, sorelin!','Hey, friends!'),('Vira, vira!','Whirl, whirl!'),('Pomelo sha!','Have an apple!'),('Stelari vento!','Star on the wind!'),('Oya!','Oops!'),('Sola, sola...','Nap time...')]),
20:(2,.84,1,'en',[("Right, let's dig in!","Right, let's dig in!"),('Mind your toes!','Mind your toes!'),('Hold the wall!','Hold the wall!'),('Bring down the mountain!','Bring down the mountain!'),('Oof!','Oof!'),('Fetch me a stool...','Fetch me a stool...')]),
21:(4,.88,1.05,'en',[('Measure twice!','Measure twice!'),('Stay put!','Stay put!'),('Level ground!','Level ground!'),('Straight and true!','Straight and true!'),('Ow!','Ow!'),('That was crooked work...','That was crooked work...')]),
22:(6,.84,1,'en',[('Boots on, lads!','Boots on, lads!'),('Heads up!','Heads up!'),('Coming down!','Coming down!'),('Rocks! Lots of rocks!','Rocks! Lots of rocks!'),('Argh!','Argh!'),('Tell the goats I tried...','Tell the goats I tried...')]),
23:(9,.82,.95,'en',[('The gravel says hello.','The gravel says hello.'),('Listen!','Listen!'),('Crack!','Crack!'),('Old stone, wake up!','Old stone, wake up!'),('Hrm!','Hrm!'),('Quiet now...','Quiet now...')]),
}
SH={'es':['¡Ja!','¡Toma!','¡Eso!'],'ar':['ها!','يلا!','هوب!'],'fr':['Hop !','Et là !','Ha !'],'ru':['Ха!','На!','Раз!'],'ja':['はっ！','せいっ！','やあっ！'],'it':['Ha!','Sha!','Eyo!'],'en':['Hah!','Take that!','Hup!']}
