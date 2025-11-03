"use client";
import { db } from "@/utils/db";
import { UserAnswer } from "@/utils/schema";
import { eq } from "drizzle-orm";
import React, { useEffect, useState } from "react";
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
  } from "@/components/ui/collapsible"
import { ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

// Simple similarity calculation function
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  
  // Convert to lowercase and split into words
  const words1 = str1.toLowerCase().split(/\s+/);
  const words2 = str2.toLowerCase().split(/\s+/);
  
  // Calculate Jaccard similarity
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

function Feedback({ params }) {
  const [feedbackList, setFeedbackList] = useState([]);
  const [avgRating,setAvgRating]=useState(0)
  const router=useRouter()
  useEffect(() => {
    GetFeedBack();
  }, []);
  const GetFeedBack = async () => {
    const result = await db
      .select()
      .from(UserAnswer)
      .where(eq(UserAnswer.mockIdRef, params.interviewId))
      .orderBy(UserAnswer.id);

    setFeedbackList(result);
    
    // Debug: Log the result to see what we're working with
    console.log('Feedback result:', result);
    console.log('Ratings:', result?.map(item => ({ rating: item.rating, type: typeof item.rating })));
    
    // Calculate average rating with proper validation
    if (result && result.length > 0) {
      // Check if all ratings are "Pending"
      const allPending = result.every(item => item.rating === 'Pending');
      
      if (allPending) {
        // If all ratings are pending, calculate based on answer similarity
        console.log('All ratings are pending, calculating similarity-based ratings');
        const similarityRatings = result.map(item => {
          const userAnswer = item.userAns?.toLowerCase() || '';
          const correctAnswer = item.correctAns?.toLowerCase() || '';
          
          // Simple similarity calculation
          const similarity = calculateSimilarity(userAnswer, correctAnswer);
          return Math.max(1, Math.round(similarity * 10)); // Scale to 1-10
        });
        
        console.log('Similarity-based ratings:', similarityRatings);
        const totalRating = similarityRatings.reduce((sum, rating) => sum + rating, 0);
        const average = totalRating / similarityRatings.length;
        setAvgRating(Math.round(average));
      } else {
        // Use actual AI-generated ratings
        const validRatings = result
          .map(item => {
            const rating = item.rating;
            // Handle different rating formats
            if (typeof rating === 'string') {
              // Extract number from string if it contains a number
              const numMatch = rating.match(/(\d+(?:\.\d+)?)/);
              return numMatch ? parseFloat(numMatch[1]) : null;
            }
            return Number(rating);
          })
          .filter(rating => !isNaN(rating) && rating > 0 && rating <= 10);
        
        console.log('Valid ratings:', validRatings);
        
        if (validRatings.length > 0) {
          const totalRating = validRatings.reduce((sum, rating) => sum + rating, 0);
          const average = totalRating / validRatings.length;
          console.log('Total rating:', totalRating, 'Average:', average);
          setAvgRating(Math.round(average));
        } else {
          console.log('No valid ratings found');
          setAvgRating(0);
        }
      }
    } else {
      setAvgRating(0);
    }
    // setAvgRating(result.reduce((sum, item) => sum + Number(item.rating), 0) / result.length)
    // console.log(avgRating)
  };
  return (
    <div className="p-10">
     
      {
        feedbackList?.length==0? <h2 className="font-bold text-xl text-gray-500">No Interview Feedback Record Found</h2> :
        <>
         <h2 className="text-3xl font-bold text-green-500">Congratulation!</h2>
         <h2 className="font-bold text-2xl">Here is your interview feedback</h2>
        <h2 className="text-primary text-lg my-3">
        Your overall interview rating <strong  className={avgRating<6?'text-red-600':'text-green-500'} >{avgRating || 0}/10</strong>
        {feedbackList.length > 0 && feedbackList.every(item => item.rating === 'Pending') && (
          <span className="text-sm text-gray-500 ml-2">(calculated from answer similarity)</span>
        )}
      </h2>

      <h2 className="text-sm text-gray-200">
        Find blow interview question with correct answer, Your answer and
        feedback for improvement{" "}
        
        </h2>
      {feedbackList&&feedbackList.map((item,index)=>(
        <Collapsible key={index} className="mt-7">
        <CollapsibleTrigger className="p-2 bg-secondary rounded-lg my-2 text-left flex items-center justify-between gap-7 w-full">{item.question} <ChevronsUpDownIcon className="h-5 w-5"/></CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col g-2">
            <h2 className="text-red-600 p-2 rounded-lg">
              <strong>Rating:</strong> {
                item.rating === 'Pending' 
                  ? `${Math.max(1, Math.round(calculateSimilarity(item.userAns?.toLowerCase() || '', item.correctAns?.toLowerCase() || '') * 10))}/10 (calculated)`
                  : `${item.rating}/10`
              }
            </h2>
            <h2 className="p-2 border rounded-lg bg-red-50 text-sm text-red-900 "><strong>Your Answer: </strong> {item.userAns} </h2>
            <h2 className="p-2 border rounded-lg bg-green-50 text-sm text-green-900 mt-2"><strong>Correct Answer: </strong> {item.correctAns} </h2>
            <h2 className="p-2 border rounded-lg bg-blue-50 text-sm text-primary mt-2"><strong>Feedback: </strong> {item.feedback} </h2>
          </div>
        </CollapsibleContent>
      </Collapsible>
      

      ))}
        </>
      }
      
      <Button onClick={()=>router.replace('/dashboard')}>Go Home</Button>
    </div>
  );
}

export default Feedback;

