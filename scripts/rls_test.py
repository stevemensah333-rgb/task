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
for n in 'abc':
    email=f'rls-test-{n}-{ts}@mailinator.com'
    s,d=req('POST','/auth/v1/signup',body={'email':email,'password':pw})
    tok=d.get('access_token') if isinstance(d,dict) else None
    print(f'signup {n}: HTTP {s}, session returned: {bool(tok)}', '' if tok else d)
    users[n]=tok
if not all(users.values()): sys.exit('No session after signup -> Confirm email is still ON')
A,B,C=users['a'],users['b'],users['c']
results=[]
def ok(c,m):
    results.append(bool(c)); print(('PASS ' if c else 'FAIL ')+m)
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
# ── Sharing (migration 002) ───────────────────────────────────────────────
emailB=f'rls-test-b-{ts}@mailinator.com'
s,d=req('POST','/rest/v1/lists',A,{'name':'A shared list'},rep); ls=d[0]['id']
s,d=req('POST','/rest/v1/items',A,{'list_id':ls,'text':'shared item','due_date':'2026-01-01'},rep); isx=d[0]['id']
ok(s==201 and d[0]['due_date']=='2026-01-01' and isinstance(d[0]['position'],(int,float)),'items have due_date and position')
s,d=req('POST','/rest/v1/rpc/share_list',None,{'p_list_id':ls,'p_email':emailB}); ok(s in (401,403),f'signed-out visitor cannot call share_list (HTTP {s})')
s,d=req('POST','/rest/v1/rpc/share_list',B,{'p_list_id':ls,'p_email':emailB}); ok(s>=400 and 'not_owner' in str(d),'B cannot share A\'s list with themselves')
s,d=req('POST','/rest/v1/rpc/share_list',A,{'p_list_id':ls,'p_email':'nobody-'+str(ts)+'@mailinator.com'}); ok(s>=400 and 'user_not_found' in str(d),'sharing with unknown email fails')
s,d=req('POST','/rest/v1/rpc/share_list',A,{'p_list_id':ls,'p_email':f'rls-test-a-{ts}@mailinator.com'}); ok(s>=400 and 'cannot_share_with_self' in str(d),'cannot share with self')
s,d=req('POST','/rest/v1/rpc/share_list',A,{'p_list_id':ls,'p_email':emailB.upper()}); ok(s==200,f'A shares list with B (email case-insensitive) (HTTP {s})')
s,d=req('POST','/rest/v1/list_shares',B,{'list_id':la,'user_id':json.loads(__import__('base64').urlsafe_b64decode(B.split('.')[1]+'==').decode())['sub'],'email':'x'},rep); ok(s in (401,403),f'B cannot insert a share row directly (HTTP {s})')
s,d=req('GET','/rest/v1/lists?select=id',B); ids=[r['id'] for r in d]; ok(ls in ids and la not in ids,'B sees the shared list but not A\'s unshared list')
s,d=req('GET',f'/rest/v1/items?list_id=eq.{ls}&select=text',B); ok(d==[{'text':'shared item'}],'B reads items of shared list')
s,d=req('POST','/rest/v1/items',B,{'list_id':ls,'text':'added by B'},rep); ok(s==201,'B adds item to shared list'); ibs=d[0]['id']
s,d=req('PATCH',f'/rest/v1/items?id=eq.{isx}',B,{'done':True,'text':'edited by B'},rep); ok(len(d)==1 and d[0]['done'],'B edits and ticks item in shared list')
s,d=req('PATCH',f'/rest/v1/items?id=eq.{isx}',B,{'list_id':lb},rep); ok(s in (401,403),f'B cannot move a shared item to another list (HTTP {s})')
s,d=req('PATCH',f'/rest/v1/items?id=eq.{isx}',B,{'user_id':uidA},rep); ok(s in (401,403),f'item owner column cannot be changed (HTTP {s})')
s,d=req('PATCH',f'/rest/v1/lists?id=eq.{ls}',B,{'name':'renamed by B'},rep); ok(d==[],'B cannot rename the shared list')
s,d=req('DELETE',f'/rest/v1/lists?id=eq.{ls}',B,None,rep); ok(d==[],'B cannot delete the shared list')
s,d=req('GET',f'/rest/v1/list_shares?list_id=eq.{ls}&select=email',A); ok(d==[{'email':emailB}],'A sees who the list is shared with')
s,d=req('GET','/rest/v1/lists?select=id',C); ok(ls not in [r['id'] for r in d],'C (not shared) cannot see the shared list')
s,d=req('GET',f'/rest/v1/items?list_id=eq.{ls}&select=id',C); ok(d==[],'C cannot read shared list items')
s,d=req('GET',f'/rest/v1/list_shares?list_id=eq.{ls}&select=email',C); ok(d==[],'C cannot see share rows')
s,d=req('DELETE',f'/rest/v1/list_shares?list_id=eq.{ls}',C,None,rep); ok(d==[],'C cannot delete share rows')
s,d=req('DELETE',f'/rest/v1/items?id=eq.{ibs}',B,None,rep); ok(len(d)==1,'B deletes item in shared list')
s,d=req('DELETE',f'/rest/v1/list_shares?list_id=eq.{ls}',B,None,rep); ok(len(d)==1,'B leaves the shared list')
s,d=req('GET',f'/rest/v1/items?list_id=eq.{ls}&select=id',B); ok(d==[],'after leaving, B can no longer read items')
s,d=req('POST','/rest/v1/items',B,{'list_id':ls,'text':'sneaky'},rep); ok(s in (401,403),f'after leaving, B cannot add items (HTTP {s})')
req('POST','/rest/v1/rpc/share_list',A,{'p_list_id':ls,'p_email':emailB})
s,d=req('DELETE',f'/rest/v1/lists?id=eq.{ls}',A,None,rep); ok(len(d)==1,'A deletes shared list')
s,d=req('GET',f'/rest/v1/list_shares?list_id=eq.{ls}&select=email',A); ok(d==[],'shares removed with list (cascade)')
s,d=req('DELETE',f'/rest/v1/lists?id=eq.{la}',A,None,rep); ok(s==200 and len(d)==1,'A deletes own list')
s,d=req('GET',f'/rest/v1/items?id=eq.{ia}&select=*',A); ok(d==[],'A\'s items deleted with list (cascade)')
req('DELETE',f'/rest/v1/lists?id=eq.{lb}',B)
s,d=req('POST','/auth/v1/signup',body={'email':f'rls-test-a-{ts}@mailinator.com','password':pw}); print('duplicate signup ->',s,d.get('code') if isinstance(d,dict) else d)
s,d=req('POST','/auth/v1/token?grant_type=password',body={'email':f'rls-test-a-{ts}@mailinator.com','password':'wrong'}); print('wrong password ->',s,d.get('error_code') or d.get('code'))
print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
