"""Live security checks using ONLY explicit temporary fixture IDs and sandbox sessions.
Run with SECURITY_BUYER_SESSION and SECURITY_SELLER_SESSION pointing at test sessions.
Fixtures are created and removed by the authorized verification workflow, never this test.
"""
import json
import os
import urllib.request
import urllib.error
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
config = dict(re.findall(r'^([A-Z_]+)=["\']?([^\n"\']+)', (ROOT / '.env').read_text(), re.M))
URL = config['VITE_SUPABASE_URL']
KEY = config['VITE_SUPABASE_PUBLISHABLE_KEY']
BUYER = '9bfc8a4c-c212-43d4-ab1c-012cda3d898f'
SELLER = '8c14595a-8946-4ce2-a1ed-7b2e6be487c2'
PREFIX = '560d0eb6-3a9c-4344-af9b-aa7d1ec108'

def session(path):
    data = json.loads(Path(path).read_text())
    if 'session' in data: data = data['session']
    return data['access_token']

def call(token, path, body=None, method='POST'):
    headers = {'apikey': KEY, 'Authorization': 'Bearer ' + (token or KEY), 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
    request = urllib.request.Request(URL + '/rest/v1/' + path, data=json.dumps(body).encode() if body is not None else None, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request) as response: return response.status, json.loads(response.read() or b'null')
    except urllib.error.HTTPError as error: return error.code, json.loads(error.read() or b'null')

def denied(result):
    assert result[0] in (400, 401, 403), result

def rpc(token, name, data): return call(token, 'rpc/' + name, data)

buyer = session(os.environ['SECURITY_BUYER_SESSION'])
seller = session(os.environ['SECURITY_SELLER_SESSION'])
admin_mode = os.environ.get('SECURITY_ADMIN_PHASE') == '1'
if not admin_mode:
    # Owner checks and privileged operations are denied before any write.
    for token in (None, buyer, seller):
        for name, args in [
            ('fix_vendor_offer_credits', {'p_offer_id': PREFIX+'14'}),
            ('process_franchisee_commission', {'p_offer_id': PREFIX+'15'}),
            ('run_monthly_admin_fee', {}), ('notify_users_missing_address', {}),
        ]: denied(rpc(token, name, args))
    denied(rpc(buyer, 'charge_admin_fee_current_month', {'_user_id': SELLER}))
    assert rpc(buyer, 'has_role', {'_user_id': SELLER, '_role': 'VENDEDOR'}) == (200, False)
    assert rpc(seller, 'has_role', {'_user_id': SELLER, '_role': 'VENDEDOR'}) == (200, True)
    assert rpc(buyer, 'get_franchisee_cities', {'_user_id': SELLER}) == (200, [])
    assert len(rpc(seller, 'get_franchisee_cities', {'_user_id': SELLER})[1]) == 1
    assert rpc(buyer, 'is_franchisee_for_city', {'_user_id': SELLER, '_city': '__security_fixture_city__', '_state': 'SP'}) == (200, False)
    assert rpc(buyer, 'get_city_commission', {'p_city': '__security_fixture_city__'}) == (200, [])
    assert rpc(seller, 'get_city_commission', {'p_city': '__security_fixture_city__'})[1] == [{'commission_rate': 10}]
    denied(call(buyer, 'profiles?id=eq.'+BUYER, {'admin_fee_exempt': True}, 'PATCH'))
    denied(call(seller, 'vendors?id=eq.'+PREFIX+'11', {'status': 'APROVADO'}, 'PATCH'))
    denied(call(seller, 'withdrawal_requests', {'user_id': SELLER, 'vendor_id': PREFIX+'11', 'amount': 1, 'pix_key': 'test@example.test', 'status': 'APROVADO'}))
    for operation in ('INSERT', 'UPDATE'):
        if operation == 'INSERT':
            denied(call(buyer, 'orders', {'user_id': BUYER, 'offer_id': PREFIX+'14', 'quantity': 1, 'unit_price': 999, 'total_price': 999, 'delivery_type': 'RETIRADA', 'status': 'CONFIRMADO'}))
        else:
            assert call(buyer, 'orders?id=eq.'+PREFIX+'18', {'total_price': 999}, 'PATCH') == (200, [])
    denied(rpc(buyer, 'reserve_offer', {'p_offer_id': PREFIX+'14', 'p_quantity': 1, 'p_delivery_type': 'DELIVERY', 'p_address_id': PREFIX+'12'}))
    denied(rpc(seller, 'notify_interested_users', {'p_source_offer_id': PREFIX+'99', 'p_new_offer_id': PREFIX+'14'}))
    status, order = rpc(buyer, 'reserve_offer', {'p_offer_id': PREFIX+'14', 'p_quantity': 1, 'p_delivery_type': 'DELIVERY', 'p_address_id': PREFIX+'13'})
    assert status == 200 and isinstance(order, str), (status, order)
    wallet = call(buyer, 'wallets?user_id=eq.'+BUYER+'&select=balance', method='GET')
    assert wallet[1] == [{'balance': 95}], wallet
    assert call(buyer, 'orders?id=eq.'+PREFIX+'18'+'&select=total_price', method='GET')[1] == [{'total_price': 100}]
    print('PASS: anonymous and non-admin payout/cross-account calls denied; profile, vendor, withdrawal and order forgery blocked; own reservation debited exactly 5.')
else:
    denied(rpc(seller, 'fix_vendor_offer_credits', {'p_offer_id': PREFIX+'14'}))
    # The temporary admin retains legitimate approval and exemption controls.
    assert call(seller, 'vendors?id=eq.'+PREFIX+'11', {'status': 'APROVADO'}, 'PATCH')[0] == 200
    assert call(seller, 'profiles?id=eq.'+BUYER, {'admin_fee_exempt': True}, 'PATCH')[0] == 200
    before = call(seller, 'wallets?user_id=eq.'+SELLER+'&select=balance', method='GET')[1][0]['balance']
    result = rpc(seller, 'process_franchisee_commission', {'p_offer_id': PREFIX+'15'})
    assert result[0] in (200, 204) and result[1] is None, result
    result = rpc(seller, 'process_franchisee_commission', {'p_offer_id': PREFIX+'15'})
    assert result[0] in (200, 204) and result[1] is None, result
    after = call(seller, 'wallets?user_id=eq.'+SELLER+'&select=balance', method='GET')[1][0]['balance']
    assert after == 9, (before, after)
    ledger = call(seller, 'wallet_transactions?reference_id=eq.'+PREFIX+'15'+'&type=eq.COMISSAO&select=amount', method='GET')
    assert ledger[1] == [{'amount': 9}], ledger
    assert call(seller, 'franchises?id=eq.'+PREFIX+'16', {'active': False}, 'PATCH')[0] == 200
    print('PASS: admin approval/exemption preserved; premature vendor payout denied; repeated franchise commission credited exactly 9 once.')
