import pandas as pd,fsspec,pyarrow.parquet as pq,os
m=pd.read_pickle('m.pkl')
for u,g in m.groupby('parquet_url'):
  todo=[r for r in g.itertuples() if not os.path.exists(r.grid_cell+'.tif')]
  if not todo:continue
  with fsspec.open(u,block_size=2**20).open() as f:
    pf=pq.ParquetFile(f);n=pf.num_row_groups
    for r in todo:open(r.grid_cell+'.tif','wb').write(pf.read_row_group(r.parquet_row,columns=['DEM'])['DEM'][0].as_py())
  print(u[-16:],n,flush=True)
