import express from "express";
import { stagingStorage } from "./staging-storage";

const router = express.Router();

// Staging-specific reset endpoint (admin only)
router.post("/api/staging/reset", async (req, res) => {
  try {
    await stagingStorage.resetStagingData();
    res.json({ message: "Staging environment reset successfully" });
  } catch (error) {
    console.error("Error resetting staging data:", error);
    res.status(500).json({ error: "Failed to reset staging data" });
  }
});

// Staging status endpoint
router.get("/api/staging/status", async (req, res) => {
  try {
    const officers = await stagingStorage.getOfficers();
    const lawyers = await stagingStorage.getAllLawyers();
    
    res.json({
      environment: "staging",
      status: "active",
      data: {
        officers: officers.length,
        lawyers: lawyers.length
      },
      lastReset: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error getting staging status:", error);
    res.status(500).json({ error: "Failed to get staging status" });
  }
});

export default router;