import unittest
from datetime import date
from xml.etree import ElementTree as ET
from employers import extract
from source_candidates import shortlist
class ExpandedSources(unittest.TestCase):
 def row(self, host, title, location, desc, period='2027-01-15'):
  item=ET.Element('item')
  for key,v in dict(title=title,location=location,description=desc,expiration_date=period,link=f'https://{host}/job/test/123456789/').items(): ET.SubElement(item,key).text=v
  return extract(host,item,{'montreal':'Montréal','longueuil':'Longueuil'},date(2026,12,20))
 def test_post_deadline_and_bilingual_dedupe(self):
  h='jobs.canadapost.ca'
  fr=self.row(h,'Facteur - Agent de livraison sur appel','Montréal, QC, CA','Numéro de la demande d’emploi: 203113 Date de clôture (AAAA/MM/JJ): 2026/12/31')
  en=self.row(h,'Letter Carrier - Delivery Agent on call','Montréal, QC, CA','Job Requisition Id: 203113 Closing Date (YYYY-MM-DD): 2026-12-31')
  self.assertEqual((fr['id'],fr['category'],fr['title'],fr['until']),('203113','配送',en['title'],'2026-12-31'))
  self.assertIsNone(self.row(h,'Facteur','Montréal, QC, CA','Numéro de la demande d’emploi: 203113 Date de clôture (AAAA/MM/JJ): 2026/09/30'))
  self.assertIsNone(self.row(h,'Facteur','Montréal, QC, CA','Numéro de la demande d’emploi: 203113'))
 def test_molson_logistics_not_outside_quebec(self):
  h='jobs.molsoncoors.com'; title='Gestionnaire, répartition et planification du transport'
  self.assertEqual(self.row(h,title,'Longueuil, QC, CA','Numéro de la demande: 40259')['category'],'物流')
  self.assertIsNone(self.row(h,title,'Longueuil, ON, CA','Numéro de la demande: 40259'))
 def test_new_employers_are_candidates_only(self):
  def tags(name, url, **other):return {'tags':{'name':name,'website':url,**other}}
  found=shortlist({'elements':[tags('Test Shop','https://www.example.ca/location#hours',shop='supermarket'),tags('Dup','https://example.ca/',shop='supermarket'),tags('Invalid','https://127.0.0.1/',office='accountant'),tags('Board','https://jobs.ca/path',amenity='restaurant'),tags('Existing','https://jobs.canadapost.ca/',office='logistics')]},{'jobs.canadapost.ca'})
  self.assertEqual(len(found),1)
  self.assertEqual(found[0]['website'],'https://example.ca/')
  self.assertEqual(found[0]['status'],'review')
  self.assertNotIn('jobs',found[0])
if __name__=='__main__':unittest.main()
