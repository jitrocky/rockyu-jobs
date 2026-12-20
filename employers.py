"""Index-only sources. No application pages, employer copy, logos or application data."""
import re,html,unicodedata,datetime as dt
from urllib.parse import urlsplit,unquote
POST='jobs.canadapost.ca'
MOLSON='jobs.molsoncoors.com'
RSS={
 POST:'加拿大邮政', MOLSON:'Molson Coors',
 'careers.purolator.com':'Purolator','careers.cintas.com':'Cintas',
 'jobs.sephora.com':'Sephora','jobs.rogers.com':'Rogers','jobs.bce.ca':'Bell',
 'careers.essilorluxottica.com':'EssilorLuxottica','jobs.garda.com':'GardaWorld',
 'jobs.cascades.com':'Cascades','jobsearch.alstom.com':'Alstom','jobs.hatch.com':'Hatch'}
MAP={'aramarkcareers.com':'Aramark','jobs.dsv.com':'DSV','jobs.bombardier.com':'Bombardier',
 'jobs.canadalife.com':'Canada Life','careers.bureauveritas.com':'Bureau Veritas'}
FIRMS={**RSS,**MAP}
def norm(s):
    s=unicodedata.normalize('NFKD',html.unescape(s).replace('’',"'").lower()).encode('ascii','ignore').decode()
    return re.sub('[^a-z0-9]+','-',s).strip('-')
# Only curated short labels. Do not guess a title when an index entry is ambiguous.
labels={
'餐饮':[
('aide-cuisinier|food-prep-worker','厨房备餐员'),('cuisinier-ere-principal|lead-cook','领班厨师'),
('chef-gestionnaire|chef-manager','厨房经理'),('executive-chef|chef-executif','行政总厨'),
('sous-chef','副主厨'),('cuisinier|cook','厨师'),('plongeur|general-utility-worker|aide-general','餐饮后勤帮工'),
('barista','咖啡师'),('caissier|cashier','餐饮收银员'),('food-service-worker|prepose-au-service-alimentaire','餐饮服务员'),
('coordonnateur-trice-traiteur|business-services-coordinator','餐饮业务协调员'),('serveur|waiter','餐厅服务员')],
'配送':[
('chauffeur-livreur-et-manutentionnaire','配送兼装卸员'),('chauffeur-se-classe-1|camionneur-local-classe-1|class-1-driver','一级驾照货车司机'),
('chauffeur-livreur|courier','配送司机'),('aide-au-conducteur|driver-helper','跟车助手'),
('route-service-representative|representant-de-service-et-vente','线路服务代表'),
('agent-a-la-repartition|repartiteur|dispatcher','调度员')],
'仓库':[
('sorter|manutentionnaire|material-handler','分拣与搬运员'),
('warehouse-associate-loader|prepose-au-chargement','仓库装卸员'),
('warehouse-associate|commis-d-entrepot','仓库员工'),
('forklift|cariste','叉车操作员'),('team-lead-distribution','配送中心组长'),
('gestionnaire-des-operations-de-manutention','装卸运营经理')],
'物流':[
('material-logistics-agent','物料物流专员'),('intern-logistics','物流实习生'),
('logistics?-coordinator|coordonnateur-trice-logistique','物流协调员'),
('operations-air-import','空运进口操作员'),('operations-pharma-specialist-air-freight','医药空运专员'),
('operations-trainee','物流运营培训生'),('customs-specialist','关务专员'),('acheteur-projet|project-buyer','项目采购专员')],
'零售':[
('retail-sales-associate|representant-vente-au-detail|sales-associate|specialiste-des-ventes','门店销售顾问'),
('store-manager|gestionnaire-de-magasin|gerant-e-de-magasin','店长'),
('conseiller-conseillere-beaute|beauty-advisor','美妆顾问'),('membre-du-personnel-saisonnier','季节性店员'),
('chef-d-equipe-des-operations','运营组长'),('chef-d-equipe-experience-client','顾客体验组长'),
('chef-d-equipe-des-services','门店服务组长'),('specialiste-fragrance','香氛专员'),
('consultant-consultante-en-operations','门店运营顾问'),('eyecare-advisor','眼镜服务顾问'),
('licensed-assistant-manager','持证门店副经理'),('opticien-agree','持证配镜师')],
'行政':[
('receptionist','前台接待'),('office-support-professional|administrative-support-professional|personne-en-soutien-administratif|professionnel-le-du-soutien-administratif|administrative-assistant','行政支持专员'),
('prepose-e-aux-archives','档案管理员'),('techniciens-nes-a-la-paie|associate-payroll|associe.*paie','薪资事务专员'),
('accounts-receivable-representative|agent-e-aux-comptes-recevables','应收账款专员'),
('account-service-coordinator|coordinateur-service-des-comptes','客户账户服务协调员'),
('conseiller-ere-en-ressources-humaines','人力资源顾问'),
('bilingual-disability-claims-administrator','双语伤残理赔行政专员'),('supervisor-claims-review','理赔审核主管'),
('analyst-group-electronic-enrolment','团体保险电子登记分析员'),
('bilingual-fren-human-resources-manager','双语人力资源经理'),('facilities-coordinator','设施协调员'),
('gestionnaire-de-l-information-de-projet','项目信息管理员'),('controleur-euse-de-projets','项目控制专员')],
'生产维修':[
('production-associate-apparel-grader|operateur-de-production-gradeur','服装分级生产员'),
('production-associate-mat-roller|associe-e-de-production-enrouleur','地垫生产员'),
('electromecanicien','机电维修员'),('operateur-support-aux-presses','印刷机辅助操作员'),
('mecanicien-vehicules-lourds','重型车辆维修技师'),('mecaniciens-de-remorques','挂车维修技师'),
('maintenance-coordinator','维修协调员'),('ouvrier-entretien','维修工'),
('laboratory-technician-petroleum','石油实验室技术员'),('mecanicien-ou-electriciens','机械或电气技工'),
('superviseur-maintenance','维修主管'),('superviseur-e-de-quart','轮班主管')],
'安保':[
('agent-e-de-controle-preembarquement|pre-board-screening-officer','登机前安检员'),
('agent-de-prevention-des-pertes','防损专员'),('agent-de-securite|agent-e-de-securite|agent-de-surete','保安员'),
('superviseur-de-securite|chef-d-equipe-de-securite','安保主管')]
}
targeted={
 POST:[
  ('facteur-rural-et-suburbain|rural-and-suburban-mail-carrier','配送','城乡邮递员（替班）'),
  ('agent-de-livraison-de-colis-de-fin-de-semaine|weekend-parcel-delivery-agent','配送','周末包裹配送员'),
  ('facteur|letter-carrier|agent-de-livraison-colis|parcel-delivery-agent','配送','邮递与包裹配送'),
  ('superviseur-traitement-du-courrier|supervisor-mail-processing','物流','邮件分拣主管'),
  ('adjoint-dans-un-bureau-de-poste|post-office-assistant','行政','邮局柜台助理')],
 MOLSON:[
  ('gestionnaire-repartition|transportation-planning-manager','物流','运输调度与规划经理'),
  ('gestionnaire-distribution|distribution-manager','物流','配送运营经理'),
  ('responsable-maintenance-entrepot|warehouse-maintenance-manager','生产维修','仓库设备维护主管'),
  ('gestionnaire-de-la-chaine-d-approvisionnement|supply-chain-manager','物流','供应链经理')]
}
def postal_deadline(raw):
    match=re.search(r'(?:date de cl[oô]ture|closing date)\s*(?:\([^)]{1,16}\))?\s*:\s*(\d{4})[-/](\d{2})[-/](\d{2})',raw,re.I)
    if match:
        return dt.date(*(int(v) for v in match.groups()))
    match=re.search(r'closing date\s*\(MM/DD/YYYY\)\s*:\s*(\d{2})/(\d{2})/(\d{4})',raw,re.I)
    if match:
        m,d,y=map(int,match.groups());return dt.date(y,m,d)
def classify(host,role):
    if re.search('future-opportun|futures-opportun|talent-pool|banque-de-candidatures|ste-foy',role):return
    for pattern,category,label in targeted.get(host,[]):
        if re.match('(?:'+pattern+')(?:-|$)',role):return category,label
    for category,patterns in labels.items():
        if category=='餐饮' and host!='aramarkcareers.com':continue
        for pattern,label in patterns:
            if re.match('(?:'+pattern+')(?:-|$)',role):return category,label
def extract(host,item,places,today):
    url=(item.findtext('link' if host in RSS else '{*}loc') or '').strip()
    u=urlsplit(url)
    if u.scheme!='https' or u.netloc!=host or u.query or u.fragment or len(url)>500:return
    match=re.fullmatch(r'/(?:[A-Za-z0-9_-]+/)?job/([^/]+)/(\d{5,14})/?',unquote(u.path))
    if not match:return
    slug,code=match.groups()
    until=None; area=''
    if host in RSS:
        loc=[norm(s) for s in (item.findtext('{*}location') or '').split(',')]
        if len(loc)<3 or loc[1] not in ('qc','quebec','queb') or loc[2]!='ca':return
        city=loc[0]
        role=norm((item.findtext('title') or '').split(' (')[0])
        if city not in places or not classify(host,role):return
        until=(item.findtext('{*}expiration_date') or '')[:10]
        if until and dt.date.fromisoformat(until)<today:return
        plain=' '.join(re.sub('<[^>]+>',' ',html.unescape(item.findtext('description') or '')).split())
        raw=norm(plain)
        req=re.search(r'(?:job-requisition-i-?d|requisition-i-?d|requisition-number|numero-de-la-demande(?:-d-emploi)?|req-id|code-de-demande|numero-d-emploi|numero-de-requisition|identifiant-de-la-demande|identifiant-de-requisition|no-de-la-demande(?:-d-affichage-de-poste)?|job-id)-(\d{5,9})\b',raw)
        if host==POST:
            try:closing=postal_deadline(plain)
            except ValueError:return
            if not req or closing is None or closing<today:return
            until=min(until,closing.isoformat()) if until else closing.isoformat()
        if req:code=req[1]
        if len(loc)>3:area=loc[3]
    else:
        slug=norm(slug)
        city=next((c for c in sorted(places,key=len,reverse=True) if slug.startswith(c+'-')),None)
        if not city:return
        split=re.fullmatch(r'(.+)-(?:qc|queb|quebec)(?:-([a-z]\d[a-z]-?\d[a-z]\d))?',slug[len(city)+1:])
        if not split:return
        role,area=split.groups()
    if city not in places:return
    choice=classify(host,role)
    if not choice:return
    category,title=choice
    if host=='jobs.bombardier.com' and 'evening-shift' in role:title+='（晚班）'
    if host=='careers.purolator.com' and role.endswith('-am'):title+='（早班）'
    if host=='jobs.sephora.com' and 'temps-partiel' in role:title+='（兼职）'
    return dict(category=category,company=FIRMS[host],title=title,city=places[city],id=code,url=url,checked=str(today),auto=True,**({'until':until} if until else {}),**({'area':area[:3].upper()} if area and re.fullmatch(r'[a-z]\d[a-z]-?\d[a-z]\d',area) else {}))
