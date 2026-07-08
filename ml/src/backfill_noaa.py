import pandas as pd
import h3
import firebase_admin
from firebase_admin import firestore

firebase_admin.initialize_app()
db = firestore.client()

# 1. Load NOAA Storm Events CSV (downloaded manually or via API)
df = pd.read_csv('data/noaa_storm_events.csv')
batch = db.batch()

for index, row in df.iterrows():
    lat, lng = row['BEGIN_LAT'], row['BEGIN_LON']
    event_time = pd.to_datetime(row['BEGIN_DATE_TIME'])
    
    # 2. Convert to H3 Resolution 9
    h3_index = h3.latlng_to_cell(lat, lng, 9)
    
    # 3. Write to historical_storms collection
    doc_ref = db.collection('historical_storms').document()
    batch.set(doc_ref, {
        'h3Index': h3_index,
        'timestamp': event_time,
        'event_type': row['EVENT_TYPE'],
        'source': 'NOAA'
    })
    
    if index % 400 == 399:
        batch.commit()
        batch = db.batch()

batch.commit()
