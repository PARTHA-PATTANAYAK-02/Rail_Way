import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppShell from "./components/AppShell";
import Dashboard from "./pages/Dashboard";
import LiveTrain from "./pages/LiveTrain";
import TrainSchedule from "./pages/TrainSchedule";
import CoachComposition from "./pages/CoachComposition";
import PlatformPosition from "./pages/PlatformPosition";
import SeatAvailability from "./pages/SeatAvailability";
import FareCalculator from "./pages/FareCalculator";
import TrainsBetweenStations from "./pages/TrainsBetweenStations";
import StationBoard from "./pages/StationBoard";
import TrainAlerts from "./pages/TrainAlerts";
import DelayReport from "./pages/DelayReport";
import JourneyPlanner from "./pages/JourneyPlanner";
import TrainExplorer from "./pages/TrainExplorer";
import MyTrips from "./pages/MyTrips";
import PnrStatus from "./pages/PnrStatus";
import ErrorPage from "./pages/ErrorPage";
import ScrollToTop from "./components/ScrollToTop";
import Loading from "./components/Loading";
import SplashScreen from "./components/SplashScreen";
import RefreshSkeleton from "./components/RefreshSkeleton";

const RouteMap = lazy(() => import("./pages/RouteMap"));

function App() {
  const [bootMode, setBootMode] = useState(() => {
    try {
      return sessionStorage.getItem("railo_welcomed") === "1"
        ? "skeleton"
        : "splash";
    } catch {
      return "splash";
    }
  });
  const [wasFirstLoad] = useState(() => bootMode === "splash");

  const [uiReady, setUiReady] = useState(false);

  useEffect(() => {
    if (bootMode === "splash") {
      try {
        sessionStorage.setItem("railo_welcomed", "1");
      } catch {
        // ignore storage errors
      }
    }
  }, [bootMode]);

  return (
    <BrowserRouter>
      {bootMode === "splash" && (
        <SplashScreen
          onExitStart={() => setUiReady(true)}
          onFinish={() => {
            setUiReady(true);
            setBootMode("done");
          }}
        />
      )}
      {bootMode === "skeleton" && (
        <RefreshSkeleton
          onExitStart={() => setUiReady(true)}
          onFinish={() => {
            setUiReady(true);
            setBootMode("done");
          }}
        />
      )}
      <ScrollToTop />
      <AppShell ready={uiReady} firstLoad={wasFirstLoad}>
        <Routes>
          <Route path="/" element={<Dashboard ready={uiReady} />} />
          <Route path="/live" element={<LiveTrain />} />
          <Route path="/station" element={<StationBoard />} />
          <Route path="/alerts" element={<TrainAlerts />} />
          <Route path="/delay" element={<DelayReport />} />
          <Route path="/planner" element={<JourneyPlanner />} />
          <Route path="/explore" element={<TrainExplorer />} />
          <Route path="/trips" element={<MyTrips />} />
          <Route path="/pnr" element={<PnrStatus />} />
          <Route path="/schedule" element={<TrainSchedule />} />
          <Route
            path="/route"
            element={
              <Suspense
                fallback={
                  <div className="py-20 flex items-center justify-center p-6">
                    <Loading message="Loading interactive GIS map..." />
                  </div>
                }
              >
                <RouteMap />
              </Suspense>
            }
          />
          <Route path="/coaches" element={<CoachComposition />} />
          <Route path="/platform" element={<PlatformPosition />} />
          <Route path="/seats" element={<SeatAvailability />} />
          <Route path="/fare" element={<FareCalculator />} />
          <Route path="/between" element={<TrainsBetweenStations />} />
          <Route path="*" element={<ErrorPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
