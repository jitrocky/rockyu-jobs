import unittest
from html.parser import HTMLParser
from pathlib import Path

class Community(HTMLParser):
    active=False
    sections=0
    def __init__(self):
        super().__init__()
        self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='section' and a.get('id')=='community':
            self.active=True
            self.sections+=1
        if self.active and tag=='a':
            self.links.append((a['href'],a.get('target'),a.get('rel')))
    def handle_endtag(self,tag):
        if tag=='section':
            self.active=False

class CommunityTest(unittest.TestCase):
    def test_exact_two_official_board_links(self):
        p=Community()
        page=Path('dist/index.html').read_text()
        p.feed(page)
        self.assertEqual(p.sections,1)
        self.assertEqual([x for x in p.links if x[0].startswith('https://')],[
            ('https://www.sinoquebec.com/forum-55-1.html','_blank','noopener noreferrer'),
            ('https://www.mengchenghui.com/forum-QingzhiZhaopin-1.html','_blank','noopener noreferrer'),
        ])
        self.assertIn('#communityLinks',Path('dist/wechat-links.js').read_text())
        self.assertIn('data-cf-beacon',page)
