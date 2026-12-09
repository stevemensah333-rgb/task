import json, os, sys, time, urllib.request, urllib.error
URL=os.environ['VITE_SUPABASE_URL']; KEY=os.environ['VITE_SUPABASE_ANON_KEY']
def req(method, path, token=None, body=None, extra=None):
    h={'apikey':KEY,'Content-Type':'application/json'}
    if token: h['Authorization']='Bearer '+token
    if extra: h.update(extra)
    r=urllib.request.Request(URL+path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(r) as resp: t=resp.read().decode(); return resp.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        t=e.read().decode(); 
        try: return e.code, json.loads(t)
        except: return e.code, t
ts=int(time.time())
pw='Test-pass-'+str(ts)
users={}
for n in 'ab':
    email=f'rls-test-{n}-{ts}@mailinator.com'
    s,d=req('POST','/auth/v1/signup',body={'email':email,'password':pw})
    tok=d.get('access_token') if isinstance(d,dict) else None
    print(f'signup {n}: HTTP {s}, session returned: {bool(tok)}', '' if tok else d)
    users[n]=tok
if not all(users.values()): sys.exit('No session after signup -> Confirm email is still ON')
A,B=users['a'],users['b']
ok=lambda c,m: print(('PASS ' if c else 'FAIL ')+m)
rep={'Prefer':'return=representation'}
s,d=req('POST','/rest/v1/lists',A,{'name':'A private list'},rep); la=d[0]['id']; ok(s==201,'A creates list')
s,d=req('POST','/rest/v1/items',A,{'list_id':la,'text':'A secret item'},rep); ia=d[0]['id']; ok(s==201,'A adds item')
s,d=req('GET','/rest/v1/lists?select=*',B); ok(s==200 and d==[],'B sees none of A\'s lists')
s,d=req('GET',f'/rest/v1/lists?id=eq.{la}&select=*',B); ok(d==[],'B cannot read A\'s list by id (URL edit)')
s,d=req('GET',f'/rest/v1/items?list_id=eq.{la}&select=*',B); ok(d==[],'B cannot read A\'s items')
s,d=req('PATCH',f'/rest/v1/lists?id=eq.{la}',B,{'name':'hacked'},rep); ok(d==[],'B cannot rename A\'s list')
s,d=req('PATCH',f'/rest/v1/items?id=eq.{ia}',B,{'done':True,'text':'hacked'},rep); ok(d==[],'B cannot edit A\'s item')
s,d=req('DELETE',f'/rest/v1/items?id=eq.{ia}',B,None,rep); ok(d==[],'B cannot delete A\'s item')
s,d=req('DELETE',f'/rest/v1/lists?id=eq.{la}',B,None,rep); ok(d==[],'B cannot delete A\'s list')
s,d=req('POST','/rest/v1/items',B,{'list_id':la,'text':'injected'},rep); ok(s in (401,403),f'B cannot add item to A\'s list (HTTP {s})')
uidA=json.loads(__import__('base64').urlsafe_b64decode(A.split('.')[1]+'==').decode())['sub']
s,d=req('POST','/rest/v1/lists',B,{'name':'spoof','user_id':uidA},rep); ok(s in (401,403),f'B cannot create a list owned by A (HTTP {s})')
s,d=req('POST','/rest/v1/lists',B,{'name':'B list'},rep); lb=d[0]['id']
s,d=req('POST','/rest/v1/items',B,{'list_id':lb,'text':'B item'},rep); ib=d[0]['id']
s,d=req('PATCH',f'/rest/v1/items?id=eq.{ib}',B,{'list_id':la},rep); ok(s in (401,403),f'B cannot move own item into A\'s list (HTTP {s})')
s,d=req('PATCH',f'/rest/v1/lists?id=eq.{lb}',B,{'user_id':uidA},rep); ok(s in (401,403),f'B cannot hand own list to A (HTTP {s})')
s,d=req('GET',f'/rest/v1/lists?id=eq.{la}&select=name,items(text,done)',A); ok(d and d[0]['name']=='A private list' and d[0]['items'][0]['text']=='A secret item' and not d[0]['items'][0]['done'],'A\'s data unchanged')
s,d=req('GET','/rest/v1/lists?select=id,items(count)&items.done=eq.false',A); ok(d[0]['items'][0]['count']==1,'open-count query works')
s,d=req('POST','/rest/v1/lists',A,{'name':'   '},rep); ok(s==400,f'blank list name rejected by DB (HTTP {s})')
s,d=req('DELETE',f'/rest/v1/lists?id=eq.{la}',A,None,rep); ok(s==200 and len(d)==1,'A deletes own list')
s,d=req('GET',f'/rest/v1/items?id=eq.{ia}&select=*',A); ok(d==[],'A\'s items deleted with list (cascade)')
req('DELETE',f'/rest/v1/lists?id=eq.{lb}',B)
s,d=req('POST','/auth/v1/signup',body={'email':f'rls-test-a-{ts}@mailinator.com','password':pw}); print('duplicate signup ->',s,d.get('code') if isinstance(d,dict) else d)
s,d=req('POST','/auth/v1/token?grant_type=password',body={'email':f'rls-test-a-{ts}@mailinator.com','password':'wrong'}); print('wrong password ->',s,d.get('error_code') or d.get('code'))
