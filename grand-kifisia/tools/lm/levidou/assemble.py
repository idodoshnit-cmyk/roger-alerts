# assemble gk3/js/89n_lm_levidou.js from tools/lm/levidou/parts (usage: python3 assemble.py <gk3 dir>)
import sys,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'parts')
P=['head.js','helpers_font.js','signs2.js','catalogue.js','designs.js','core2.js','extras.js']
s=''.join(open(os.path.join(D,p)).read().rstrip('\n')+'\n' for p in P)
o=os.path.join(sys.argv[1],'js','89n_lm_levidou.js');open(o,'w').write(s);print(o,len(s.encode()),s.count('\n'))
