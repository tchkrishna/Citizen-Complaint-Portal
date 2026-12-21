package com.smartcity.portal.service;
import org.junit.jupiter.api.Test;import static org.junit.jupiter.api.Assertions.*;
class ComplaintExtensionServiceTest {
 @Test void haversineSamePointIsZero(){assertEquals(0,ComplaintExtensionService.haversine(16.3,80.4,16.3,80.4),0.001);}
 @Test void haversineNearbyPointsIsWithinOneHundredMetres(){assertTrue(ComplaintExtensionService.haversine(16.3067,80.4365,16.3070,80.4365)<100);}
 @Test void jaccardSimilarityFindsRelatedReports(){assertTrue(ComplaintExtensionService.similarity("large pothole on road near park","pothole road near park")>0.35);}
 @Test void unrelatedReportsHaveLowSimilarity(){assertTrue(ComplaintExtensionService.similarity("streetlight broken","water supply interruption")<0.35);}
}
