from pathlib import Path
import tempfile
import unittest
from sovarion.core.simulation import GameSession, great_circle_point, haversine_km
from sovarion.main import default_save_path

class SimulationTests(unittest.TestCase):
    def setUp(self): self.game=GameSession.new_campaign()
    def test_windows_save_path_is_configured(self):
        self.assertEqual(default_save_path().name, "campaign.json")
        self.assertEqual(default_save_path().parent.name, "SOVARION")
    def test_world_roster_and_starting_nation(self):
        self.assertGreaterEqual(len(self.game.campaign.nations),20)
        self.assertEqual(self.game.player.name,"Algeria")
    def test_policy_updates_state(self):
        before=self.game.player.treasury
        self.game.apply_policy("reform")
        self.assertAlmostEqual(self.game.player.treasury,before-3)
        self.assertGreater(self.game.player.stability,70)
    def test_recruit_and_movement(self):
        unit=self.game.recruit("land",36.75,3.05)
        self.assertGreater(self.game.order_move(unit.id,35.69,-.63),100)
        self.game.advance_day()
        self.assertLess(unit.supply,100)
    def test_dateline_great_circle(self):
        point=great_circle_point(10,170,10,-170,.5)
        self.assertAlmostEqual(abs(point[1]),180,delta=2)
        self.assertLess(haversine_km(10,170,10,-170),3000)
    def test_diplomacy_bilateral(self):
        self.game.sign_treaty("Morocco","trade")
        self.assertIn("trade",self.game.player.treaties["Morocco"])
        self.assertGreater(self.game.campaign.nations["Morocco"].relations["Algeria"],0)
    def test_research_completion(self):
        self.game.start_research("Public health")
        for _ in range(35): self.game.advance_day()
        self.assertIn("Public health",self.game.player.completed_research)
        self.assertIsNone(self.game.player.research)
    def test_save_round_trip(self):
        unit=self.game.recruit("air",36.7,3)
        self.game.order_move(unit.id,48.8,2.3)
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/"campaign.json"
            self.game.save(path)
            loaded=GameSession.load(path)
            self.assertEqual(loaded.day,self.game.day)
            self.assertEqual(loaded.player.name,"Algeria")
            self.assertEqual(len(loaded.campaign.formations),1)
            self.assertIsNotNone(loaded.campaign.formations[0].destination)

if __name__=="__main__": unittest.main()
