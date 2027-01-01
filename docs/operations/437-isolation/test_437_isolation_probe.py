"""Tests with synthetic claims and stubbed commands; no network, JWT or AWS."""
import datetime, importlib.util, os, pathlib, unittest
from unittest.mock import patch
os.environ['AWS437_OWNER_ID']='111111'; os.environ['AWS437_REPO_ID']='222222'
P=pathlib.Path(__file__).with_name('437-isolation-probe.py')
spec=importlib.util.spec_from_file_location('probe',P)
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
# The shipped static template is deliberately unrendered. Unit tests render
# only in memory, using fictional identifiers and no network.
UNRENDERED=m.REPO
m.REPO='fixture-owner/fixture-repo'
m.CALLER=m.REPO+'/.github/workflows/437-isolation-caller.yml'
m.REUSABLE=m.REPO+'/.github/workflows/437-isolation-reusable.yml'
m.BAD_REUSABLE=m.REPO+'/.github/workflows/437-isolation-wrong-reusable.yml'

def ctx(case='positive'):
    branch=m.NEG if case=='wrong_branch' else m.BR
    env=m.WRONG_ENV if case=='wrong_env' else m.ENV
    workflow=m.CALLER+'@'+branch
    return dict(repository=m.REPO,ref=branch,workflow_ref=workflow,event='push',environment=env,run_id='123')
class Contracts(unittest.TestCase):
    def test_unresolved_repo_fails_before_token(self):
        self.assertEqual(UNRENDERED,'__AWS437_ISOLATED_REPO__')
        with patch.object(m,'REPO',UNRENDERED):
            c=ctx()
            c['repository']='__AWS437_ISOLATED_REPO__'
            with self.assertRaises(m.Stop):m.validate_context(c,'positive')
    def test_formal_repo_fails_before_token(self):
        for forbidden in ('vincentmango-wen/aws-cert-roadmap-lab','Vincentmango-Wen/AWS-CERT-ROADMAP-LAB'):
            with patch.object(m,'REPO',forbidden):
                c=ctx()
                c['repository']=m.REPO
                with self.assertRaises(m.Stop):m.validate_context(c,'positive')
    def test_rendered_subject_and_guard(self):
        self.assertEqual(m.expected_claims(ctx(),'positive')['sub'],'repo:fixture-owner@111111/fixture-repo@222222:environment:aws437-isolation-20270101')
        m.validate_context(ctx(),'positive')

    def test_local_caller_guard(self):
        c=ctx(); c['workflow_ref']=m.REPO+'/.github/workflows/unapproved.yml@'+m.BR
        with self.assertRaises(m.Stop):m.validate_context(c,'positive')
    def test_static_workflows_remain_inert_and_placeholder_scoped(self):
        files=sorted(P.parent.glob('*.yml'))
        self.assertEqual({x.name for x in files},{'437-isolation-caller.yml','437-isolation-reusable.yml','437-isolation-wrong-reusable.yml','437-isolation-renamed.yml','437-isolation-case-variant.yml','437-isolation-same-display.yml'})
        self.assertEqual(len({p.name.casefold() for p in files}),len(files))
        for p in files:
            text=p.read_text()
            self.assertIn("github.repository == '__AWS437_ISOLATED_REPO__'",text)
            self.assertNotIn('refs/heads/master',text)
            self.assertNotIn('workflow_dispatch',text)
            self.assertNotIn('pull_request_target',text)
            self.assertNotIn('secrets: inherit',text)
            self.assertIn('persist-credentials: false',text)
            self.assertIn('github.run_attempt == 1',text)
    def test_real_guard_variants(self):
        for x in m.ALIASES:
            c=ctx(); c['workflow_ref']=m.REPO+'/.github/workflows/'+x+'@'+m.BR
            m.validate_context(c,'caller_guard')
        with self.assertRaises(m.Stop):m.validate_context(ctx(),'caller_guard')
    def test_deadline_exact(self):
        t=datetime.datetime(2099,1,1,tzinfo=datetime.timezone.utc)
        m.window('2099-01-01T00:45:00Z',45,t)
        with self.assertRaises(m.Stop):m.window('2099-01-01T00:44:59Z',45,t)
        with self.assertRaises(m.Stop):m.window('bad',1,t)
    def test_claim_expected_differences(self):
        for case in ('wrong_branch','wrong_env','wrong_reusable','direct','wrong_aud','mirror','positive'):
            c=ctx(case); claims=m.expected_claims(c,case)
            claims.update(iss='https://token.actions.githubusercontent.com',exp=4070908800,nbf=1)
            m.validate_claims(claims,c,case,now_epoch=2000000000)
            claims['repository_id']='bad'
            with self.assertRaises(m.Stop):m.validate_claims(claims,c,case,now_epoch=2000000000)
    def test_sts_negative_requires_denial(self):
        for case in ('wrong_branch','wrong_env','wrong_reusable','direct','mirror'):
            m.assert_sts_denial(case,'AccessDenied','')
            for code in ('InvalidIdentityToken','ExpiredToken','Unknown',''):
                with self.assertRaises(m.Stop):m.assert_sts_denial(case,code,'')
        m.assert_sts_denial('wrong_aud','InvalidIdentityToken','Incorrect token audience')
        with self.assertRaises(m.Stop):m.assert_sts_denial('wrong_aud','InvalidIdentityToken','other failure')
    def test_s3_expected_failure_exact(self):
        for expect in ('AccessDenied','PreconditionFailed'):
            m.check_error(expect,expect)
            with self.assertRaises(m.Stop):m.check_error(expect,'InternalError')
            with self.assertRaises(m.Stop):m.check_error(expect,None)
    def test_synthetic_matrix(self):
        cases=m.s3_matrix()
        self.assertEqual(len(set(x[0] for x in cases)),len(cases))
        names={x[0] for x in cases}
        self.assertTrue({'receipt_first','receipt_duplicate','receipt_no_header','receipt_delete','state_initial','state_cas','state_stale','state_wildcard','state_reads_receipt','receipt_writes_state','state_writes_receipt','state_list'}<=names)
        self.assertEqual([x[0] for x in cases if x[4] is None],['receipt_first','state_initial','state_read_initial','state_cas','state_read_latest'])

class Transaction(unittest.TestCase):
    def setUp(self):
        self.now=datetime.datetime(2099,1,1,tzinfo=datetime.timezone.utc)
        self.deadline='2099-01-01T03:00:00Z'
        self.account='000000000000'; self.nonce='0123456789abcdefabcd'
        self.p=patch.object(m,'utcnow',return_value=self.now); self.p.start()
        self.block=patch('subprocess.run',side_effect=AssertionError('network forbidden'));self.block.start()
    def tearDown(self): self.block.stop(); self.p.stop()
    def test_expired_before_token(self):
        with patch.object(m,'token_for') as token:
            with self.assertRaises(m.Stop):m.assume(ctx('wrong_env'),'wrong_env','state',self.account,self.nonce,'2099-01-01T00:01:00Z')
            token.assert_not_called()
    def test_real_negative_cli_path_no_credential_use(self):
        def fake(args,creds=None):
            self.assertIsNone(creds); self.assertEqual(args[:2],['sts','assume-role-with-web-identity'])
            self.assertEqual(args[args.index('--duration-seconds')+1],'900')
            f=pathlib.Path(args[args.index('--web-identity-token')+1].removeprefix('file://'))
            self.assertEqual(f.read_text(),'MOCK_ONLY')
            self.assertEqual(f.stat().st_mode&0o777,0o600)
            self.tokenfile=f
            return None,'AccessDenied','not printed'
        with patch.object(m,'token_for',return_value='MOCK_ONLY'),patch.object(m,'aws',side_effect=fake):
            self.assertIsNone(m.assume(ctx('wrong_branch'),'wrong_branch','receipt',self.account,self.nonce,self.deadline))
        self.assertFalse(self.tokenfile.exists())
    def test_negative_credentials_stop_no_s3(self):
        with patch.object(m,'token_for',return_value='MOCK_ONLY'),patch.object(m,'aws',return_value=({'Credentials':{}},None,'')) as a:
            with self.assertRaises(m.Stop):m.assume(ctx('wrong_branch'),'wrong_branch','receipt',self.account,self.nonce,self.deadline)
            self.assertEqual(a.call_count,1)
    def test_positive_identity_and_duration(self):
        arn=f'arn:aws:sts::{self.account}:assumed-role/aws437-iso-{self.nonce}-receipt/aws437-isolation'
        cred={'Expiration':'2099-01-01T00:15:00Z','AccessKeyId':'MOCK','SecretAccessKey':'MOCK','SessionToken':'MOCK'}
        with patch.object(m,'token_for',return_value='MOCK_ONLY'),patch.object(m,'aws',side_effect=[({'AssumedRoleUser':{'Arn':arn},'Credentials':cred},None,''),({'Arn':arn,'Account':self.account},None,'')]):
            self.assertEqual(m.assume(ctx(),'positive','receipt',self.account,self.nonce,self.deadline),cred)
        cred['Expiration']='2099-01-01T00:16:00Z'
        with patch.object(m,'token_for',return_value='MOCK_ONLY'),patch.object(m,'aws',return_value=({'AssumedRoleUser':{'Arn':arn},'Credentials':cred},None,'')):
            with self.assertRaises(m.Stop):m.assume(ctx(),'positive','receipt',self.account,self.nonce,self.deadline)
    def test_s3_actual_matrix_arguments_and_payload(self):
        matrix=m.s3_matrix()
        self.index=0
        self.calls=[]
        creds={'receipt':{'Expiration':'2099-01-01T00:15:00Z'},'state':{'Expiration':'2099-01-01T00:15:00Z'}}
        def fake(args,cred=None):
            row=matrix[self.index];self.index+=1
            name,role,bucket,op,expected,key,body,cond=row
            self.assertIs(cred,creds[role])
            self.assertEqual(args[args.index('--bucket')+1],f'aws437-iso-{self.nonce}-{bucket}')
            self.assertEqual(args[args.index('--expected-bucket-owner')+1],self.account)
            if key:self.assertEqual(args[args.index('--key')+1],key)
            if op=='delete_version':self.assertEqual(args[args.index('--version-id')+1],'mock-version')
            if op=='put':
                self.assertEqual(pathlib.Path(args[args.index('--body')+1]).read_bytes(),body)
                if cond=='none_star':self.assertEqual(args[args.index('--if-none-match')+1],'*')
                elif cond=='match_initial':self.assertEqual(args[args.index('--if-match')+1],'"etag_initial"')
                elif cond=='match_star':self.assertEqual(args[args.index('--if-match')+1],'*')
                else:self.assertNotIn('--if-match',args);self.assertNotIn('--if-none-match',args)
            if expected:return None,expected,'do not expose'
            if op=='get':
                pathlib.Path(args[-1]).write_bytes(body)
                return {'ETag':'"etag_initial"' if name=='state_read_initial' else '"etag_latest"'},None,''
            return {'VersionId':'mock-version'},None,''
        with patch.object(m,'aws',side_effect=fake):
            m.s3_run(self.account,self.nonce,self.deadline,creds)
        self.assertEqual(self.index,24)
    def test_unexpected_s3_stops_after_first_call(self):
        creds={'receipt':{'Expiration':'2099-01-01T00:15:00Z'},'state':{'Expiration':'2099-01-01T00:15:00Z'}}
        with patch.object(m,'aws',return_value=(None,'InternalError','')) as a:
            with self.assertRaises(m.Stop):m.s3_run(self.account,self.nonce,self.deadline,creds)
            self.assertEqual(a.call_count,1)

if __name__=='__main__': unittest.main()
