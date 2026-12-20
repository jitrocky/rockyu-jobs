import unittest
from discover import *
class Discovery(unittest.TestCase):
 def test_area(self):
    def item(loc):return ET.fromstring('<url><loc>'+loc+'</loc></url>')
    url='https://careers.walmart.ca/job/montreal/can-prepose-au-dechargement/4853/104699014624'
    self.assertEqual(candidate(W,item(url))['category'],'仓库')
    for val in (url.replace('montreal','toronto'),url.replace(W,'example.com'),url+'?x=1',url.replace('dechargement','unknown')):
        self.assertIsNone(candidate(W,item(val)))
 def test_food(self):
    j=ET.fromstring('<url><loc>https://careers.accor.com/global/en/job/commis-debarrasseur-in-sofitel-montreal-canada-jid-123</loc></url>')
    self.assertEqual(candidate(A,j)['category'],'餐饮')
 def test_expiry(self):
    j=ET.fromstring('<item><location>Laval, QC, CA</location><title>Administrative Associate</title><link>https://jobs.scotiabank.com/job/Laval-role/111111/</link><description>Requisition ID: 123456</description><expiration_date>2000-01-01</expiration_date></item>')
    self.assertIsNone(candidate(S,j))
    j.remove(j.find('expiration_date'))
    self.assertEqual(candidate(S,j)['id'],'123456')
