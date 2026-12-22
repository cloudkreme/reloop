"""Build aggregate diagnostics only. Run python audit-dmc.py [DMC directory] from reloop-app."""
import sys, json
from pathlib import Path
import pandas as pd
import numpy as np
from sklearn.metrics import roc_auc_score, brier_score_loss

here = Path(__file__).resolve().parent
source = Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads/kk'
research = here.parent/'Riset-ReLoop-ID'
keys = ['orderID','articleID','colorCode','sizeCode']
def read(name):
    return pd.read_csv(source/(name+'.txt'), sep=';', keep_default_na=False, dtype={k:str for k in keys})

train = read('orders_train')
bad = train.duplicated(keys,False) | ~train.returnQuantity.between(0,train.quantity)
assert train.orderID[bad].nunique()==10
train = train.loc[~train.orderID.isin(train.orderID[bad]) & (train.orderDate<'2015-08-01')].copy()
train['label'] = train.groupby('orderID').returnQuantity.transform('max').gt(0)
unique = train.drop_duplicates('orderID')
assert len(unique)==664583
fallback = unique.label.mean()
rates = train.drop_duplicates(['orderID','productGroup']).groupby('productGroup').label.mean()
test = read('orders_class')
truth = read('realclass_DMC_2016')
assert len(test)==len(truth)==341098 and test.orderDate.min()>='2015-10-01'
assert not test.orderID.isin(train.orderID).any()
test = test.merge(truth,on=keys,how='left',validate='1:1')
assert test.returnQuantity.notna().all()
test['baseline'] = test.productGroup.map(rates).fillna(fallback)
cat = test.drop_duplicates(['orderID','productGroup']).groupby('orderID').baseline.mean()
test['multi']=test.groupby(['orderID','articleID']).sizeCode.transform('nunique').gt(1)
test['voucher']=test.voucherID.ne('0')
g=test.groupby('orderID')
y=g.returnQuantity.max().gt(0).astype(int)
model=json.loads((here/'data/dmc-portable.json').read_text())
w=model['coefficients']
p=1/(1+np.exp(-(model['intercept']+w['items']*np.log1p(g.quantity.sum())+w['multi']*g.multi.max()+w['voucher']*g.voucher.max())))
saved=pd.read_csv(research/'DMC-portable/test_scores.csv',index_col='orderID').sort_index()
assert y.index.equals(cat.index) and saved.index.equals(y.index) and np.array_equal(saved.actual,y)
assert np.allclose(saved.probability,p,atol=1e-10,rtol=0)
demo=pd.read_csv(research/'orders-simulated-IDR.csv')
app=pd.read_json(here/'data/idr.json')
assert np.array_equal(demo[['order_id','order_value_idr','quantity_of_item','multi_size','voucher_used']].values,app[['id','value','qty','multi','voucher']].values)
report=dict(model=model['version'],n=len(y),category_auc=float(roc_auc_score(y,cat)),model_auc=float(roc_auc_score(y,p)),category_brier=float(brier_score_loss(y,cat)),model_brier=float(brier_score_loss(y,p)),demo_n=len(demo),synthetic_rate=float(demo.was_returned.mean()))
print(report)
(here/'data/dmc-audit.json').write_text(json.dumps(report,indent=2)+'\n')
