import unittest,datetime as dt
from sync import jobs,now
class TestFeed(unittest.TestCase):
 def test_filter(self):
    j=dict(id=1,url='https://jobicy.com/jobs/1-example',companyName='Test',jobTitle='Designer',pubDate=(now()-dt.timedelta(hours=1)).isoformat(),jobGeo='Canada')
    k=dict(j,id=2,url='https://jobicy.com/jobs/2-example',jobTitle=' designer ')
    self.assertEqual(len(list(jobs([j,j,k]))),1)
    for patch in [dict(jobGeo='Anywhere'),dict(url='https://example.com/jobs/a'),dict(expiryDate=now().isoformat())]:
        self.assertEqual(list(jobs([dict(j,**patch)])),[])
    self.assertEqual(len(list(jobs([j,dict(k,companyName='Other')]))),2)
