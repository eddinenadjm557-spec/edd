"""Panda3D desktop client for SOVARION."""
from __future__ import annotations
import math, random
from pathlib import Path
from panda3d.core import AmbientLight, DirectionalLight, Filename, LineSegs, TextNode, TextureStage, Vec4, loadPrcFileData, globalClock
from direct.showbase.ShowBase import ShowBase
from direct.gui.DirectGui import DirectButton, DirectFrame, DirectLabel, DirectOptionMenu
from direct.gui.OnscreenText import OnscreenText
from sovarion.core.simulation import GameSession
from sovarion.core.world import LOCATIONS

loadPrcFileData("", "window-title SOVARION - World Hegemony")
loadPrcFileData("", "win-size 1600 900")
loadPrcFileData("", "sync-video true")

class SOVARIONApp(ShowBase):
    def __init__(self, session: GameSession, save_path: Path):
        super().__init__()
        self.session, self.save_path = session, save_path
        self.selected_location = next(x for x in LOCATIONS if x[0] == "Algiers")
        self.dragging, self.last_mouse = False, None
        self.globe_heading = self.globe_pitch = 0.0
        self.marker_nodes = []
        self.setBackgroundColor(0.008, 0.018, 0.035, 1)
        self.camera.setPos(0, -8.5, 0.45)
        self.camera.lookAt(0, 0, 0)
        self.globe_root = self.render.attachNewNode("globe-root")
        self.earth = self.loader.loadModel("models/misc/sphere")
        self.earth.reparentTo(self.globe_root)
        self.earth.setScale(2.0)
        self._texture_earth()
        ambient = AmbientLight("ambient")
        ambient.setColor(Vec4(.44, .50, .62, 1))
        self.globe_root.setLight(self.globe_root.attachNewNode(ambient))
        sun = DirectionalLight("sun")
        sun.setColor(Vec4(1, .88, .70, 1))
        sun_np = self.globe_root.attachNewNode(sun)
        sun_np.setHpr(-35, -25, 0)
        self.globe_root.setLight(sun_np)
        self._stars()
        self._grid()
        self._markers()
        self._build_ui()
        self._refresh()
        self.taskMgr.add(self._update, "sovarion-update")
        self.accept("escape", self._quit)
        self.accept("mouse1", self._begin_drag)
        self.accept("mouse1-up", self._end_drag)
        self.accept("wheel_up", self._zoom, [-.5])
        self.accept("wheel_down", self._zoom, [.5])
        self.accept("f5", self._save)
        self.accept("space", self._advance)

    def _texture_earth(self):
        try:
            from PIL import Image, ImageDraw
            import tempfile
            w, h = 1440, 720
            image = Image.new("RGB", (w, h), (13, 53, 82))
            draw = ImageDraw.Draw(image)
            land = [
                [(75,150),(120,105),(205,75),(290,90),(340,130),(315,180),(270,195),(250,245),(215,280),(190,350),(145,330),(125,265),(90,220)],
                [(260,350),(310,370),(345,435),(330,510),(295,610),(260,570),(240,485)],
                [(400,125),(465,100),(535,120),(585,160),(570,205),(515,215),(480,195),(445,230),(405,195)],
                [(500,250),(555,265),(585,330),(570,405),(535,500),(500,465),(480,370)],
                [(620,125),(710,95),(820,105),(905,145),(980,165),(1040,210),(1000,250),(925,235),(885,280),(820,250),(765,220),(700,240),(650,195)],
                [(760,290),(825,275),(865,330),(850,410),(805,480),(775,420)],
                [(1010,380),(1085,350),(1170,365),(1225,415),(1195,465),(1110,470),(1040,435)],
                [(1200,135),(1290,110),(1360,150),(1340,215),(1270,225),(1215,190)]
            ]
            for polygon in land:
                draw.polygon(polygon, fill=(42,112,91), outline=(81,157,130))
            draw.rectangle((0,0,w,20), fill=(185,213,221))
            draw.rectangle((0,h-20,w,h), fill=(185,213,221))
            for y in (180,360,540):
                draw.line((0,y,w,y), fill=(34,89,118), width=1)
            path = Path(tempfile.gettempdir()) / "sovarion_earth_stylized.png"
            image.save(path)
            tex = self.loader.loadTexture(Filename.fromOsSpecific(str(path)))
            self.earth.setTexture(TextureStage.getDefault(), tex, 1)
        except Exception as exc:
            print("Texture fallback:", exc)

    def _stars(self):
        rng = random.Random(19)
        lines = LineSegs("starfield")
        lines.setThickness(2)
        lines.setColor(.55,.72,.88,.65)
        for _ in range(450):
            x,y,z = rng.uniform(-18,18),rng.uniform(7,22),rng.uniform(-10,10)
            lines.moveTo(x,y,z)
            lines.drawTo(x+.012,y,z+.012)
        self.render.attachNewNode(lines.create())

    @staticmethod
    def _xyz(lat, lon, radius=2.01):
        a,b = math.radians(lat), math.radians(lon)
        return radius*math.cos(a)*math.sin(b), -radius*math.cos(a)*math.cos(b), radius*math.sin(a)

    def _grid(self):
        lines = LineSegs("globe-grid")
        lines.setThickness(1)
        lines.setColor(.22,.55,.72,.24)
        for lat in range(-60,61,30):
            for lon in range(0,361,4):
                p=self._xyz(lat,lon,2.008)
                if lon == 0: lines.moveTo(*p)
                else: lines.drawTo(*p)
        for lon in range(0,180,30):
            for lat in range(-90,91,3):
                p=self._xyz(lat,lon,2.008)
                if lat == -90: lines.moveTo(*p)
                else: lines.drawTo(*p)
        self.globe_root.attachNewNode(lines.create())

    def _markers(self):
        for node in self.marker_nodes: node.removeNode()
        self.marker_nodes.clear()
        nation=self.session.campaign.player_nation
        for name,country,kind,lat,lon in LOCATIONS:
            if country != nation: continue
            node=self.loader.loadModel("models/misc/sphere")
            node.reparentTo(self.globe_root)
            node.setScale(.026 if kind=="city" else .021)
            node.setPos(*self._xyz(lat,lon,2.045))
            node.setColor({"city":(.25,.88,1,1),"port":(.2,.92,.62,1),"airport":(1,.72,.28,1)}[kind])
            self.marker_nodes.append(node)

    def _build_ui(self):
        self.left=DirectFrame(frameColor=(.025,.055,.09,.96),frameSize=(-.98,-.52,-.94,.94),pos=(-.01,0,0))
        self.right=DirectFrame(frameColor=(.025,.055,.09,.96),frameSize=(-.98,-.52,-.94,.94),pos=(.99,0,0))
        self._label("SOVARION",(-.93,0,.84),.085,(.88,.78,.52,1),self.left)
        self._label("WORLD HEGEMONY / PYTHON DESKTOP",(-.93,0,.75),.023,parent=self.left)
        self._label("PLAYER NATION",(-.92,0,.62),.025,parent=self.left)
        names=sorted(self.session.campaign.nations)
        self.country_menu=DirectOptionMenu(text=self.session.campaign.player_nation,scale=.04,items=names,
            initialitem=names.index(self.session.campaign.player_nation),command=self._select_nation,
            pos=(-.78,0,.52),frameColor=(.08,.16,.23,1),text_fg=(.9,.94,.97,1),
            item_text_fg=(.9,.94,.97,1))
        self._label("GOVERNMENT & ECONOMY",(-.92,0,.38),.026,parent=self.left)
        self.stats=self._label("",(-.92,0,.29),.023,parent=self.left)
        self._button("PUBLIC REFORM  -3B",(-.77,0,.08),self._policy,["reform"],self.left)
        self._button("RAISE TAX  +5B",(-.77,0,-.02),self._policy,["tax"],self.left)
        self._button("DEFENCE BUDGET  -6B",(-.77,0,-.12),self._policy,["defense"],self.left)
        self._label("DIPLOMACY",(-.92,0,-.25),.026,parent=self.left)
        targets=[n for n in names if n!=self.session.campaign.player_nation]
        self.diplomacy_target=targets[0]
        self.diplomacy_menu=DirectOptionMenu(text=self.diplomacy_target,scale=.03,items=targets,
            initialitem=0,command=self._set_target,pos=(-.78,0,-.36),
            frameColor=(.08,.16,.23,1),text_fg=(.9,.94,.97,1),item_text_fg=(.9,.94,.97,1))
        self._button("SIGN TRADE TREATY",(-.77,0,-.48),self._treaty,["trade"],self.left)
        self._button("NON-AGGRESSION PACT",(-.77,0,-.58),self._treaty,["pact"],self.left)
        self._button("SCIENCE ACCORD",(-.77,0,-.68),self._treaty,["science"],self.left)
        self._button("SAVE CAMPAIGN  [F5]",(-.77,0,-.82),self._save,[],self.left)

        self._label("STRATEGIC COMMAND",(-.93,0,.84),.046,(.88,.78,.52,1),self.right)
        self.clock=self._label("",(-.93,0,.74),.026,parent=self.right)
        self._label("FIELD FORMATIONS",(-.93,0,.62),.026,parent=self.right)
        self.domain_menu=DirectOptionMenu(text="land",scale=.032,items=["land","air","naval"],initialitem=0,
            pos=(-.72,0,.52),frameColor=(.08,.16,.23,1),text_fg=(.9,.94,.97,1),item_text_fg=(.9,.94,.97,1))
        self._button("RECRUIT AT SELECTED CITY",(-.66,0,.41),self._recruit,[],self.right)
        self.location_menu=DirectOptionMenu(text="Algiers",scale=.029,
            items=[x[0] for x in LOCATIONS if x[1]==self.session.campaign.player_nation],
            initialitem=0,command=self._select_location,pos=(-.72,0,.30),
            frameColor=(.08,.16,.23,1),text_fg=(.9,.94,.97,1),item_text_fg=(.9,.94,.97,1))
        self._button("ORDER MOVE TO SELECTED CITY",(-.66,0,.19),self._move,[],self.right)
        self._button("SIMULATE ENGAGEMENT",(-.66,0,.08),self._engage,[],self.right)
        self._label("RESEARCH PROGRAMME",(-.93,0,-.04),.026,parent=self.right)
        projects=["Industrial automation","Renewable energy","Logistics network","Aerospace engineering","Maritime engineering","Public health","National innovation"]
        self.research_menu=DirectOptionMenu(text=projects[0],scale=.025,items=projects,initialitem=0,
            pos=(-.70,0,-.14),frameColor=(.08,.16,.23,1),text_fg=(.9,.94,.97,1),item_text_fg=(.9,.94,.97,1))
        self._button("START RESEARCH",(-.66,0,-.25),self._research,[],self.right)
        self._button("ADVANCE ONE DAY  [SPACE]",(-.66,0,-.37),self._advance,[],self.right)
        self._button("PAUSE / RESUME",(-.66,0,-.48),self._pause,[],self.right)
        self._label("WORLD EVENT FEED",(-.93,0,-.60),.026,parent=self.right)
        self.events=self._label("",(-.93,0,-.68),.017,parent=self.right)
        self.status=OnscreenText(text="Drag globe to rotate | Mouse wheel to zoom",pos=(0,-.94),
            scale=.026,fg=(.65,.76,.85,1),align=TextNode.ACenter)

    def _label(self,text,pos,scale,color=(.78,.86,.92,1),parent=None):
        return DirectLabel(text=text,text_align=TextNode.ALeft,text_fg=color,text_scale=scale,
            frameColor=(0,0,0,0),pos=pos,parent=parent or self.aspect2d)

    def _button(self,text,pos,command,args=None,parent=None):
        return DirectButton(text=text,scale=.032,pos=pos,command=command,extraArgs=args or [],
            parent=parent or self.aspect2d,frameColor=(.08,.18,.27,1),text_fg=(.9,.94,.97,1),
            text_scale=.72,relief=1,pressEffect=True)

    def _select_nation(self,name):
        try:
            self.session.select_nation(name)
            self.diplomacy_target=next(n for n in self.session.campaign.nations if n!=name)
            self.diplomacy_menu["items"]=[n for n in sorted(self.session.campaign.nations) if n!=name]
            self.diplomacy_menu.set(self.diplomacy_target)
            locs=[x[0] for x in LOCATIONS if x[1]==name]
            self.location_menu["items"]=locs or ["No curated locations"]
            self.location_menu.set(locs[0] if locs else "No curated locations")
            if locs: self._select_location(locs[0])
            self._markers()
            self._refresh()
        except (ValueError, StopIteration) as exc: self._notify(str(exc))

    def _set_target(self,name): self.diplomacy_target=name
    def _select_location(self,name):
        self.selected_location=next((x for x in LOCATIONS if x[0]==name),self.selected_location)
        self._notify("Selected location: "+name)
    def _run(self,action):
        try: action(); self._refresh()
        except ValueError as exc: self._notify(str(exc))
    def _policy(self,policy): self._run(lambda:self.session.apply_policy(policy))
    def _treaty(self,treaty): self._run(lambda:self.session.sign_treaty(self.diplomacy_target,treaty))
    def _recruit(self):
        row=self.selected_location
        self._run(lambda:self.session.recruit(self.domain_menu.get(),row[3],row[4]))
    def _move(self):
        units=[u for u in self.session.campaign.formations if u.owner==self.session.campaign.player_nation]
        if not units: self._notify("Recruit a formation first."); return
        row=self.selected_location
        self._run(lambda:self.session.order_move(units[-1].id,row[3],row[4]))
    def _engage(self):
        units=[u for u in self.session.campaign.formations if u.owner==self.session.campaign.player_nation]
        if not units: self._notify("Recruit a formation first."); return
        self._run(lambda:self.session.resolve_engagement(units[-1].id))
    def _research(self): self._run(lambda:self.session.start_research(self.research_menu.get()))
    def _advance(self): self.session.advance_day(); self._refresh()
    def _pause(self): self.session.campaign.paused=not self.session.campaign.paused; self._refresh()
    def _save(self):
        try: self.session.save(self.save_path); self._notify("Campaign saved: "+str(self.save_path))
        except OSError as exc: self._notify("Save failed: "+str(exc))
    def _refresh(self):
        n=self.session.player
        self.stats["text"]=(
            "CAPITAL     "+n.capital+"\n"+
            "TREASURY    "+format(n.treasury,",.1f")+"B\n"+
            "GDP MODEL   "+format(n.gdp,",.1f")+"B\n"+
            "STABILITY   "+format(n.stability,".0f")+"/100\n"+
            "APPROVAL    "+format(n.approval,".0f")+"/100\n"+
            "READINESS   "+format(n.readiness,".0f")+"/100\n"+
            "INDUSTRY    "+format(n.industry,".0f")+"/100\n"+
            "ENERGY      "+format(n.energy,".0f")+"/100\n"+
            "FOOD        "+format(n.food,".0f")+"/100\n"+
            "ELECTION    "+str(n.election_days)+" DAYS")
        self.clock["text"]="DAY "+str(self.session.day).zfill(3)+" | "+("PAUSED" if self.session.campaign.paused else "RUNNING")
        owned=[u for u in self.session.campaign.formations if u.owner==n.name]
        lines=[u.name+" ["+u.domain.upper()+"] STR "+format(u.strength,".0f")+" SUP "+format(u.supply,".0f") for u in owned[-4:]]
        lines.append("Research: "+(n.research+" ("+str(n.research_days_left)+" days)" if n.research else "idle"))
        lines += ["D"+str(e.day).zfill(3)+" "+e.category+": "+e.title for e in self.session.campaign.events[:5]]
        self.events["text"]="\n".join(lines)
        self._update_unit_markers()

    def _update_unit_markers(self):
        if hasattr(self,"unit_nodes"):
            for node in self.unit_nodes: node.removeNode()
        self.unit_nodes=[]
        for unit in self.session.campaign.formations:
            node=self.loader.loadModel("models/misc/sphere")
            node.reparentTo(self.globe_root)
            node.setScale(.044)
            node.setPos(*self._xyz(unit.latitude,unit.longitude,2.065))
            node.setColor((.95,.72,.28,1) if unit.owner==self.session.campaign.player_nation else (.9,.3,.25,1))
            self.unit_nodes.append(node)

    def _notify(self,message): self.status.setText(message)
    def _begin_drag(self):
        if self.mouseWatcherNode.hasMouse():
            self.dragging=True; self.last_mouse=self.mouseWatcherNode.getMouse()
    def _end_drag(self): self.dragging=False; self.last_mouse=None
    def _zoom(self,amount):
        p=self.camera.getPos(); self.camera.setPos(p.x,min(-4.5,max(-15,p.y+amount)),p.z)
    def _update(self,task):
        if self.dragging and self.mouseWatcherNode.hasMouse():
            current=self.mouseWatcherNode.getMouse()
            if self.last_mouse is not None:
                delta=current-self.last_mouse
                self.globe_heading-=delta.x*110
                self.globe_pitch=max(-75,min(75,self.globe_pitch+delta.y*90))
                self.globe_root.setHpr(self.globe_heading,self.globe_pitch,0)
            self.last_mouse=current
        self._time=getattr(self,"_time",0)+globalClock.getDt()
        if not self.session.campaign.paused and self._time>=35:
            self._time=0; self.session.advance_day(); self._refresh()
        return task.cont
    def _quit(self):
        self.session.save(self.save_path)
        self.userExit()

def run_session(session:GameSession,save_path:Path):
    SOVARIONApp(session,save_path).run()
