import glob,os
R='/home/claude/dl/rb2/Assets/Avatars/'
H=dict(hero='Adults/Male_Adult_12',m2='Adults/Male_Adult_09',m3='Adults/Male_Adult_16',f1='Adults/Female_Adult_05',f2='Adults/Female_Adult_13',f3='Adults/Female_Adult_08',biz='Professions/Business_Male_07',cop='Professions/Police_Male_04',m4='Adults/Male_Adult_06',m5='Adults/Male_Adult_02',m6='Adults/Male_Adult_17',f4='Adults/Female_Adult_01',f5='Adults/Female_Adult_15',f6='Adults/Female_Adult_07',courier='Professions/Delivery_Male_01',suit='Professions/Business_Male_03',
w1='Professions/Business_Female_01',w2='Professions/Security_Female_01',m7='Adults/Male_Adult_04',m8='Adults/Male_Adult_01',m9='Adults/Male_Adult_08',f7='Adults/Female_Adult_12',f8='Adults/Female_Adult_14',f9='Adults/Female_Adult_17',f10='Adults/Female_Adult_06')
def tx(k,part,kind='color'):
  L=[t for t in glob.glob(R+H[k]+'/Textures/*.tga') if f'_{part}_{kind}' in t.lower()];return L[0] if L else None
