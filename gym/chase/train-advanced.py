"""Train the route-feature student with behavioural cloning and DAgger.
Run with OPENBLAS_NUM_THREADS=1 python train-advanced.py bc|dagger.
Requires numpy and scikit-learn. Model format matches the gym's NN.MLP.
"""
import json, sys
import numpy as np
from sklearn.neural_network import MLPClassifier
mode=sys.argv[1]
with open('advanced-samples.json') as f: data=json.load(f)
X=np.asarray([d[0] for d in data],dtype=np.float32)
y=np.asarray([d[1] for d in data])
model=MLPClassifier(hidden_layer_sizes=(64,64,32),activation='relu',solver='adam',batch_size=128,max_iter=35,random_state=44,learning_rate_init=.002,early_stopping=False,tol=1e-5)
model.fit(X,y)
def pack(arr):return np.round(arr.astype(float),5).tolist()
obj={'sizes':[X.shape[1],64,64,32,4],'W':[pack(w.ravel()) for w in model.coefs_],'b':[pack(b) for b in model.intercepts_]}
path='advanced-network.json'
result={} if mode=='bc' else json.load(open(path))
result[mode]=obj
result[mode+'Training']={'samples':len(X),'epochs':model.n_iter_,'trainingAccuracy':float(model.score(X,y)),'loss':float(model.loss_)}
with open(path,'w') as f:json.dump(result,f,separators=(',',':'))
print(mode,result[mode+'Training'])
