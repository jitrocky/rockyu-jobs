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

class EmployerIndexes(unittest.TestCase):
 def rss(self,host,title,city,description):
    node=ET.Element('item')
    for k,v in [('title',title),('location',city),('link','https://'+host+'/job/example/111111/'),('description',description)]:
        ET.SubElement(node,k).text=v
    return extract(host,node,places,today)
 def test_bilingual(self):
    h='careers.cintas.com'
    a=self.rss(h,'Personne en soutien administratif','Boucherville, QC, CA','No de la demande d’affichage de poste : 242358')
    b=self.rss(h,'Office Support Professional','Boucherville, QC, CA','Requisition Number : 242358')
    self.assertEqual(a['id'],b['id'])
    self.assertEqual(a['category'],'行政')
 def test_location(self):
    for place in ('Laval, France','Laval, ON, CA','Ottawa, ON, CA',''):
        self.assertIsNone(self.rss('jobs.sephora.com','Beauty Advisor',place,''))
    self.assertIsNone(self.rss('jobs.rogers.com','Store Manager - Future Opportunities','Laval, QC, CA',''))
    self.assertEqual(self.rss('careers.purolator.com','Manutentionnaire AM','Anjou, Québec, CA','')['category'],'仓库')
 def test_restaurant(self):
    host='aramarkcareers.com'
    item=ET.fromstring('<url><loc>https://aramarkcareers.com/Canada/job/Montr%C3%A9al-Cook-QC-H4N-1X3/12345678/</loc></url>')
    self.assertEqual(extract(host,item,places,today)['city'],'Montréal')
    item[0].text=item[0].text.replace('QC','ON')
    self.assertIsNone(extract(host,item,places,today))
