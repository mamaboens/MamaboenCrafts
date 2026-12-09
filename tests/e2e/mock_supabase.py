"""Respons Supabase tiruan untuk uji UI Playwright (jaringan sandbox tidak bisa ke supabase.co).
Data katalog dibentuk dari content/ yang sama dengan seed database."""
import json, re, time, uuid
from urllib.parse import urlparse, parse_qs

import os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'content')
prods = json.load(open(f'{ROOT}/products.json'))
prices = json.load(open(f'{ROOT}/harga-stok.json'))['varian']
cats = {c['slug']: c for c in prods['kategori']}

PRODUCTS = []
for p in prods['produk']:
    hidden = p['perlu_cek_hak_cipta']
    PRODUCTS.append({
        'id': str(uuid.uuid5(uuid.NAMESPACE_URL, p['slug'])), 'slug': p['slug'], 'name': p['nama'],
        'material': p['bahan'], 'description': p['deskripsi'], 'is_active': not hidden, 'needs_rights_check': hidden,
        'created_at': '2026-12-09T07:10:02Z', 'low_stock_threshold': 3,
        'category_id': str(uuid.uuid5(uuid.NAMESPACE_URL, p['kategori'])),
        'category': {'slug': p['kategori'], 'name': cats[p['kategori']]['nama']},
        'product_images': [{'path': f"{p['slug']}/detail.jpg", 'sort_order': 0}],
        'product_variants': [{'id': str(uuid.uuid5(uuid.NAMESPACE_URL, p['slug'] + v['varian'])), 'label': v['varian'],
                              'price': v['harga'], 'stock': v['stok'], 'reserved': 0, 'sort_order': i}
                             for i, v in enumerate([x for x in prices if x['produk'] == p['slug']])],
    })
CATEGORIES = [{'id': str(uuid.uuid5(uuid.NAMESPACE_URL, c['slug'])), 'slug': c['slug'], 'name': c['nama'], 'description': c['deskripsi'],
               'cover_path': None, 'sort_order': i + 1} for i, c in enumerate(prods['kategori'])]
STORE = {
    'headline': 'Kerajinan tangan, satu per satu.',
    'story': 'Setiap gelang, gantungan kunci, dan strap di Mamaboen Crafts dibuat dengan tangan, dari memilih manik sampai memasang kait. Karena dirangkai satu per satu, setiap karya punya sedikit perbedaan dari yang lain.\n\nMamaboen membuat enam jenis kerajinan.',
    'process_steps': [
        {'title': 'Disimpul dan dirangkai dengan tangan', 'body': 'Tali disimpul dan manik dirangkai satu per satu.', 'image': 'pembuat-mamaboen'},
        {'title': 'Dipasang kait dan rantai', 'body': 'Kait lobster atau ring dipasang.', 'image': 'gelang-bunga-kristal-detail'},
        {'title': 'Dikemas siap kado', 'body': 'Setiap karya ditempel di kartu atau dimasukkan ke plastik.', 'image': 'kemasan'},
    ],
    'whatsapp': None, 'instagram': None, 'city': None,
    'bank_name': None, 'bank_account_name': None, 'bank_account_number': None,
}

SHIPPING_RATES = [
    {'id': str(uuid.uuid5(uuid.NAMESPACE_URL, 'rate-jabodetabek')), 'zone': 'Jabodetabek', 'courier': 'JNE', 'service': 'REG', 'price': 12000, 'eta_days': '1-2 hari', 'is_active': True},
    {'id': str(uuid.uuid5(uuid.NAMESPACE_URL, 'rate-jawa')), 'zone': 'Pulau Jawa', 'courier': 'JNE', 'service': 'REG', 'price': 18000, 'eta_days': '2-3 hari', 'is_active': True},
]

USER_ID = '11111111-1111-4111-8111-111111111111'
EMAIL = 'pelanggan@example.com'
PASSWORD = 'rahasia123'


class MockSupabase:
    def __init__(self, role='customer', fail_products=False, showcases=None):
        import copy
        self.products = copy.deepcopy(PRODUCTS)
        self.categories = copy.deepcopy(CATEGORIES)
        self.store = copy.deepcopy(STORE)
        self.showcases = showcases or []
        self.shipping_rates = copy.deepcopy(SHIPPING_RATES)
        self.cart_items = []
        self.orders = []
        self.moves = []
        self.uploads = []
        self.role = role
        self.fail_products = fail_products
        self.profile = {'id': USER_ID, 'full_name': 'Sari Pelanggan', 'whatsapp': None, 'role': role}
        self.addresses = []
        self.calls = []

    def _user(self):
        return {'id': USER_ID, 'aud': 'authenticated', 'role': 'authenticated', 'email': EMAIL,
                'email_confirmed_at': '2026-12-09T00:00:00Z', 'app_metadata': {}, 'user_metadata': {},
                'created_at': '2026-12-09T00:00:00Z'}

    def _session(self):
        import base64
        b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
        token = b({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b({'sub': USER_ID, 'exp': int(time.time()) + 3600, 'role': 'authenticated', 'email': EMAIL, 'aud': 'authenticated'}) + '.c2ln'
        return {'access_token': token,
                'refresh_token': 'r1', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600,
                'token_type': 'bearer', 'user': self._user()}

    def handle(self, route):
        req = route.request
        u = urlparse(req.url)
        path, q = u.path, parse_qs(u.query)
        m = req.method
        self.calls.append(f'{m} {path}')
        J = lambda body, status=200: route.fulfill(status=status, content_type='application/json', body=json.dumps(body),
                                                   headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
        if m == 'OPTIONS':
            return J({}, 200)
        # ---------- auth
        if path == '/auth/v1/token':
            body = json.loads(req.post_data or '{}')
            if body.get('email') == EMAIL and body.get('password') == PASSWORD:
                return J(self._session())
            return J({'code': 400, 'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'}, 400)
        if path == '/auth/v1/signup':
            body = json.loads(req.post_data or '{}')
            if body.get('email') == EMAIL:
                return J({'code': 422, 'error_code': 'user_already_exists', 'msg': 'User already registered'}, 422)
            return J({**self._user(), 'id': str(uuid.uuid4()), 'email': body.get('email'), 'email_confirmed_at': None, 'identities': [{}]})
        if path == '/auth/v1/recover':
            return J({})
        if path == '/auth/v1/logout':
            return route.fulfill(status=204, body='', headers={'access-control-allow-origin': '*'})
        if path == '/auth/v1/user':
            return J(self._user())
        # ---------- rest
        NC = lambda status=204: route.fulfill(status=status, body='', headers={'access-control-allow-origin': '*'})
        body = (lambda: json.loads(req.post_data or '{}'))
        if path == '/rest/v1/products':
            if self.fail_products:
                return J({'message': 'internal error'}, 500)
            rows = [p for p in self.products if 'is_active' not in q or p['is_active']]
            return J(rows)
        if path == '/rest/v1/categories':
            idq = (q.get('id') or [''])[0].replace('eq.', '')
            if m == 'GET':
                return J(sorted(self.categories, key=lambda c: c['sort_order']))
            if m == 'POST':
                row = body(); row = row[0] if isinstance(row, list) else row
                row['id'] = str(uuid.uuid4()); self.categories.append(row); return NC(201)
            if m == 'PATCH':
                for c in self.categories:
                    if c['id'] == idq: c.update(body())
                return NC()
            if m == 'DELETE':
                if any(p['category_id'] == idq for p in self.products):
                    return J({'code': '23503', 'message': 'update or delete on table "categories" violates foreign key constraint'}, 409)
                self.categories = [c for c in self.categories if c['id'] != idq]; return NC()
        if path == '/rest/v1/store_profile':
            if m == 'GET':
                return J(self.store)
            row = body(); row = row[0] if isinstance(row, list) else row
            row.pop('id', None); self.store.update(row); return NC(201)
        if path == '/rest/v1/showcases':
            if m == 'GET':
                return J(sorted(self.showcases, key=lambda s: s['month'], reverse=True))
            if m == 'DELETE':
                idq = (q.get('id') or [''])[0].replace('eq.', '')
                self.showcases = [x for x in self.showcases if x['id'] != idq]; return NC()
        if path == '/rest/v1/shipping_rates':
            idq = (q.get('id') or [''])[0].replace('eq.', '')
            if m == 'GET':
                rows = [r for r in self.shipping_rates if 'is_active' not in q or r['is_active']]
                return J(rows)
            if m == 'POST':
                row = body(); row = row[0] if isinstance(row, list) else row
                row['id'] = str(uuid.uuid4()); self.shipping_rates.append(row); return NC(201)
            if m == 'PATCH':
                for r in self.shipping_rates:
                    if r['id'] == idq: r.update(body())
                return NC()
            if m == 'DELETE':
                self.shipping_rates = [r for r in self.shipping_rates if r['id'] != idq]; return NC()
        if path == '/rest/v1/cart_items':
            if m == 'DELETE':
                self.cart_items = []; return NC()
            if m == 'POST':
                rows = body(); self.cart_items.extend(rows if isinstance(rows, list) else [rows]); return NC(201)
            return J(self.cart_items)
        if path == '/rest/v1/orders':
            idq = (q.get('id') or [''])[0].replace('eq.', '')
            if idq:
                found = next((o for o in self.orders if o['id'] == idq), None)
                return J(found)
            return J(self.orders)
        if path == '/rest/v1/sales_lines':
            lines = []
            for o in self.orders:
                if o['status'] in ('dibayar', 'diproses', 'dikirim', 'selesai'):
                    for it in o.get('order_items', []):
                        lines.append({
                            'order_id': o['id'], 'order_number': o['order_number'], 'status': o['status'],
                            'paid_at': o.get('paid_at') or o['created_at'],
                            'paid_date': (o.get('paid_at') or o['created_at'])[:10],
                            'product_name': it['product_name'], 'variant_label': it['variant_label'],
                            'quantity': it['quantity'], 'unit_price': it['unit_price'],
                            'line_total': it['quantity'] * it['unit_price'], 'category_name': None,
                        })
            return J(lines)
        if path == '/rest/v1/stock_movements':
            pid = (q.get('variant.product_id') or [''])[0].replace('eq.', '')
            prod = next((p for p in self.products if p['id'] == pid), None)
            vids = {v['id']: v['label'] for v in (prod or {}).get('product_variants', [])}
            return J([{**mv, 'variant': {'label': vids[mv['variant_id']], 'product_id': pid}} for mv in reversed(self.moves) if mv['variant_id'] in vids])
        if path.startswith('/rest/v1/rpc/'):
            fn = path.rsplit('/', 1)[1]
            a = body()
            self.calls.append(f'RPC {fn} {json.dumps(a)}')
            if self.role != 'owner':
                return J({'code': 'P0001', 'message': 'khusus pemilik toko'}, 400)
            if fn == 'adjust_stock':
                for p in self.products:
                    for v in p['product_variants']:
                        if v['id'] == a['p_variant_id']:
                            if v['stock'] + a['p_delta'] < v['reserved']:
                                return J({'code': '23514', 'message': 'new row for relation "product_variants" violates check constraint "product_variants_check"'}, 400)
                            v['stock'] += a['p_delta']
                            self.moves.append({'id': len(self.moves) + 1, 'variant_id': v['id'], 'delta': a['p_delta'], 'reason': a['p_reason'],
                                               'note': a.get('p_note'), 'actor': USER_ID, 'created_at': '2026-12-09T08:00:00Z'})
                            return J(v['stock'])
            if fn == 'owner_save_product':
                d = a['p']
                cat = next(c for c in self.categories if c['id'] == d['category_id'])
                prod = next((p for p in self.products if p['id'] == d.get('id')), None)
                if prod is None:
                    slug = re.sub(r'[^a-z0-9]+', '-', d['name'].lower()).strip('-')
                    prod = {'id': str(uuid.uuid4()), 'slug': slug, 'created_at': '2026-12-09T09:00:00Z', 'needs_rights_check': False, 'product_variants': []}
                    self.products.insert(0, prod)
                old = {v['id']: v for v in prod['product_variants']}
                vs = []
                for i, v in enumerate(d['variants']):
                    if v.get('id'):
                        ov = old[v['id']]; ov.update({'label': v['label'], 'price': v['price'], 'sort_order': i}); vs.append(ov)
                    else:
                        nv = {'id': str(uuid.uuid4()), 'label': v['label'], 'price': v['price'], 'stock': v.get('initial_stock') or 0, 'reserved': 0, 'sort_order': i}
                        if nv['stock']:
                            self.moves.append({'id': len(self.moves) + 1, 'variant_id': nv['id'], 'delta': nv['stock'], 'reason': 'produksi', 'note': 'Stok awal', 'actor': USER_ID, 'created_at': '2026-12-09T09:00:00Z'})
                        vs.append(nv)
                prod.update({'name': d['name'], 'material': d['material'], 'description': d['description'], 'is_active': d['is_active'],
                             'low_stock_threshold': d['low_stock_threshold'], 'category_id': cat['id'],
                             'category': {'slug': cat['slug'], 'name': cat['name']}, 'product_variants': vs,
                             'product_images': [{'path': x, 'sort_order': i} for i, x in enumerate(d['images'])]})
                return J(prod['id'])
            if fn == 'owner_delete_product':
                self.products = [p for p in self.products if p['id'] != a['p_id']]; return NC()
            if fn == 'owner_save_showcase':
                d = a['p']
                sc = next((x for x in self.showcases if x['month'] == d['month']), None)
                if sc is None:
                    sc = {'id': str(uuid.uuid4()), 'month': d['month']}; self.showcases.append(sc)
                counters = {'featured': 0, 'new': 0}
                items = []
                for it in d['items']:
                    items.append({'product_id': it['product_id'], 'kind': it['kind'], 'sort_order': counters[it['kind']]}); counters[it['kind']] += 1
                sc.update({'theme': d['theme'], 'description': d['description'] or None, 'banner_path': d['banner_path'], 'showcase_items': items})
                return J(sc['id'])
        if path.startswith('/storage/v1/object/sign/'):
            return J({'signedURL': '/object/public/product-images/sample.jpg'})
        if path.startswith('/storage/v1/object/'):
            if m == 'POST':
                key = path.split('/storage/v1/object/', 1)[1]
                self.uploads.append(key); return J({'Key': key, 'Id': str(uuid.uuid4())})
            if m == 'DELETE':
                return J([])
            # Foto publik: kirim JPEG kecil agar tag <img> tidak error.
            return route.fulfill(status=200, content_type='image/jpeg', body=open(os.path.join(os.path.dirname(__file__), 'sample.jpg'), 'rb').read(),
                                 headers={'access-control-allow-origin': '*'})
        if path == '/rest/v1/profiles':
            if m == 'GET':
                if (q.get('id') or [''])[0].startswith('in.'):
                    return J([self.profile])
                return J(self.profile)
            if m == 'PATCH':
                self.profile.update(json.loads(req.post_data or '{}'))
                return route.fulfill(status=204, body='', headers={'access-control-allow-origin': '*'})
        if path == '/rest/v1/addresses':
            idq = (q.get('id') or [''])[0].replace('eq.', '')
            if m == 'GET':
                return J(sorted(self.addresses, key=lambda a: not a['is_default']))
            if m == 'POST':
                row = json.loads(req.post_data or '{}')
                row = row[0] if isinstance(row, list) else row
                row['id'] = str(uuid.uuid4())
                self.addresses.append(row)
                return route.fulfill(status=201, body='', headers={'access-control-allow-origin': '*'})
            if m == 'PATCH':
                patch = json.loads(req.post_data or '{}')
                for a in self.addresses:
                    if (idq and a['id'] == idq) or (not idq and 'is_default' in q):
                        a.update(patch)
                return route.fulfill(status=204, body='', headers={'access-control-allow-origin': '*'})
            if m == 'DELETE':
                self.addresses = [a for a in self.addresses if a['id'] != idq]
                return route.fulfill(status=204, body='', headers={'access-control-allow-origin': '*'})
        return J({'message': f'tidak dimock: {m} {path}'}, 404)
